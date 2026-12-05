import { Prisma } from "@prisma/client";
import type { NextRequest } from "next/server";
import { z } from "zod";

import { getPrisma } from "@/lib/db/prisma";
import { handleApiError, jsonResponse } from "@/lib/security/api-response";
import { canAccessBrand } from "@/lib/security/member-brand-access";
import { requireWorkspaceApiPermission } from "@/lib/security/workspace-api";
import { readJsonBody } from "@/lib/security/write-request";
import { normalizeWorkspaceFolderName } from "@/lib/workspace-files/policy";

const folderInput = z.object({
  businessBrandId: z.string().uuid(),
  name: z.string().trim().min(1).max(100).regex(/^[^\p{Cc}]+$/u),
});

export async function POST(request: NextRequest) {
  const gate = await requireWorkspaceApiPermission("edit_content");
  if (!gate.ok) return gate.response;
  const body = await readJsonBody(request, 4096);
  if (!body.ok) return jsonResponse({ ok: false, code: "invalid_request" }, body.status);
  const input = folderInput.safeParse(body.body);
  if (!input.success) return jsonResponse({ ok: false, code: "invalid_name" }, 400);

  const { businessBrandId } = input.data;
  const name = normalizeWorkspaceFolderName(input.data.name);
  if (!name) return jsonResponse({ ok: false, code: "invalid_name" }, 400);
  if (!await canAccessBrand(gate.access, businessBrandId)) {
    return jsonResponse({ ok: false, code: "not_found" }, 404);
  }

  const prisma = getPrisma();
  if (!prisma) return jsonResponse({ ok: false, code: "unavailable" }, 503);
  const clientId = gate.access.activeClientId;
  try {
    const folder = await prisma.$transaction(async (tx) => {
      const created = await tx.workspaceFileFolder.create({
        data: { clientId, businessBrandId, name },
        select: { id: true },
      });
      await tx.auditLog.create({ data: {
        clientId, profileId: gate.access.profileId,
        action: "workspace_file.folder_created",
        entityType: "workspace_file_folder", entityId: created.id,
        metadata: { businessBrandId },
      }});
      return created;
    });
    return jsonResponse({ ok: true, id: folder.id }, 201);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") return jsonResponse({ ok: false, code: "folder_exists" }, 409);
      if (error.code === "P2003") return jsonResponse({ ok: false, code: "not_found" }, 404);
    }
    return handleApiError("workspace-file-folder", error, "The folder could not be created.");
  }
}
