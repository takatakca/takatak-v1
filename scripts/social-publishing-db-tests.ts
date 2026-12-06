// Social publishing engine against a real PostgreSQL database (ephemeral CI
// Supabase or local). The in-memory suite (qa:social-publishing) cannot catch
// enum, raw-SQL or constraint mistakes: this one runs the real queue, the real
// FOR UPDATE SKIP LOCKED lease claim, the worker, the receipt write and the job
// finalization on Postgres. Only the network is faked (a Bluesky transport), so
// nothing is ever posted. Synthetic data only; refuses non-loopback databases.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { getPrisma } from "@/lib/db/prisma";
import {
  claimSocialPublicationJob,
  processSocialPublicationJob,
  queueSocialPostPublication,
} from "@/lib/social/publishing/publication-jobs";
import type { BlueskyPublishTransport } from "@/lib/social/publishing/bluesky-publisher";
import { readPublicationReceipt } from "@/lib/social/publishing/publication-model";

async function main() {
  const host = new URL(process.env.DATABASE_URL ?? "postgresql://invalid").hostname;
  if (host !== "127.0.0.1" && host !== "localhost") {
    throw new Error("Refusing to run: DATABASE_URL must be loopback.");
  }
  const prisma = getPrisma()!;
  const did = `did:plc:takatakci${randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const postUri = `at://${did}/app.bsky.feed.post/3kci${randomUUID().slice(0, 8)}`;
  const caption = `Test TAKATAK CI ${randomUUID()}`;

  const client = await prisma.client.create({ data: { name: `Social publishing CI ${randomUUID()}` } });
  const brand = await prisma.businessBrand.create({ data: { clientId: client.id, name: "Marque CI" } });
  const connection = await prisma.socialProviderConnection.create({
    data: {
      clientId: client.id,
      businessBrandId: brand.id,
      provider: "bluesky",
      status: "connected",
      scopes: ["atproto", "transition:generic"],
    },
  });
  const account = await prisma.socialAccount.create({
    data: {
      clientId: client.id,
      businessBrandId: brand.id,
      platform: "bluesky",
      status: "connected",
      accessStatus: "selected",
      isAvailableThroughAuth: true,
      externalAccountId: did,
      providerConnectionId: connection.id,
    },
  });
  const post = await prisma.socialPost.create({
    data: {
      clientId: client.id,
      businessBrandId: brand.id,
      socialAccountId: account.id,
      platform: "bluesky",
      caption,
      status: "approved",
    },
  });
  await prisma.approval.create({ data: { clientId: client.id, businessBrandId: brand.id, socialPostId: post.id, status: "approved" } });

  // 1. Queue: one job, Job.provider is a valid enum value, the network is in metadata.
  const queued = await queueSocialPostPublication({ clientId: client.id, socialPostId: post.id, requestedByProfileId: null, scheduledFor: new Date(Date.now() - 1_000) });
  assert.ok(queued.ok, JSON.stringify(queued));
  const replay = await queueSocialPostPublication({ clientId: client.id, socialPostId: post.id, requestedByProfileId: null, scheduledFor: new Date(Date.now() - 1_000) });
  assert.ok(replay.ok && replay.replayed && replay.jobId === queued.jobId, "a second request reuses the same job");
  const jobs = await prisma.job.findMany({ where: { clientId: client.id, type: "approve_post" } });
  assert.equal(jobs.length, 1, "exactly one publication job");
  assert.equal(jobs[0].provider, "internal");
  assert.equal((jobs[0].metadata as Record<string, unknown>).publicationProvider, "bluesky");
  assert.equal((await prisma.socialPost.findUniqueOrThrow({ where: { id: post.id } })).status, "scheduled");
  console.log("PASS queueing writes one job with Job.provider internal on PostgreSQL; a replay reuses it");

  // 2. Lease: the raw-SQL claim takes the job once; a second claim gets nothing while the lease holds.
  const claimed = await claimSocialPublicationJob({ jobId: queued.jobId });
  assert.ok(claimed, "the queued job is claimed");
  assert.equal(claimed.clientId, client.id);
  assert.equal(await claimSocialPublicationJob({ jobId: queued.jobId }), null, "a leased job cannot be claimed twice");
  console.log("PASS the FOR UPDATE SKIP LOCKED lease claims the job once");

  // 3. Worker: publish through a fake Bluesky transport; receipt and job are written on PostgreSQL.
  const calls: string[] = [];
  const transport: BlueskyPublishTransport = async (request) => {
    calls.push(request.nsid);
    if (request.nsid === "com.atproto.repo.createRecord") return { status: 200, body: { uri: postUri, cid: "bafyci" } };
    return { status: 200, body: { uri: postUri, cid: "bafyci", value: { text: caption, createdAt: new Date().toISOString() } } };
  };
  const outcome = await processSocialPublicationJob(claimed, {
    blueskyTransportFor: async () => transport,
    workspaceCanWrite: async () => ({ allowed: true as const }),
  });
  assert.deepEqual(outcome, { outcome: "published", socialPostId: post.id, remotePostId: postUri, replayed: false });
  assert.deepEqual(calls, ["com.atproto.repo.createRecord", "com.atproto.repo.getRecord"]);
  const published = await prisma.socialPost.findUniqueOrThrow({ where: { id: post.id } });
  assert.equal(published.status, "published");
  const receipt = readPublicationReceipt(published.metadata);
  assert.equal(receipt?.state, "confirmed");
  assert.equal(receipt?.remotePostId, postUri);
  assert.equal(receipt?.provider, "bluesky");
  const done = await prisma.job.findUniqueOrThrow({ where: { id: queued.jobId } });
  assert.equal(done.status, "completed");
  assert.equal(done.leaseOwner, null);
  const logs = await prisma.jobLog.findMany({ where: { jobId: queued.jobId } });
  assert.ok(logs.length >= 2, "queue and publication are logged");
  assert.ok(!JSON.stringify(logs).includes(caption), "the caption is never logged");
  console.log("PASS the worker publishes, writes a confirmed receipt and completes the job on PostgreSQL");

  // 4. A published post is never queued again; an unapproved post is refused.
  assert.deepEqual(
    await queueSocialPostPublication({ clientId: client.id, socialPostId: post.id, requestedByProfileId: null, scheduledFor: new Date() }),
    { ok: false, reason: "already_published" },
  );
  const pending = await prisma.socialPost.create({
    data: { clientId: client.id, businessBrandId: brand.id, socialAccountId: account.id, platform: "bluesky", caption: "pending", status: "pending_approval" },
  });
  await prisma.approval.create({ data: { clientId: client.id, socialPostId: pending.id, status: "pending" } });
  const refused = await queueSocialPostPublication({ clientId: client.id, socialPostId: pending.id, requestedByProfileId: null, scheduledFor: new Date() });
  assert.equal(refused.ok, false);
  assert.equal(await prisma.job.count({ where: { clientId: client.id, type: "approve_post" } }), 1, "no job for a refused post");
  console.log("PASS a published post is not queued again and an unapproved post is refused");

  // 5. Another workspace sees nothing of this post.
  const other = await prisma.client.create({ data: { name: `Other workspace ${randomUUID()}` } });
  assert.deepEqual(
    await queueSocialPostPublication({ clientId: other.id, socialPostId: post.id, requestedByProfileId: null, scheduledFor: new Date() }),
    { ok: false, reason: "not_found" },
  );
  console.log("PASS another workspace cannot queue this workspace's post");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
