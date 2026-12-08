"use server";

import { isProbeable, probeConnector, type ProbeResult } from "@/lib/growth/connector-probes";
import { getServerAccessContext } from "@/lib/security/access-context";

/** Platform staff only: run one real, read-only connection test for a connector. */
export async function testConnectorAction(key: string): Promise<ProbeResult> {
  const { access } = await getServerAccessContext();
  if (access.mode !== "platform_admin") return { ok: false, detail: "Only TAKATAK platform staff can test connectors." };
  if (!isProbeable(key)) return { ok: false, detail: "This connector has no automatic test yet." };
  return probeConnector(key);
}
