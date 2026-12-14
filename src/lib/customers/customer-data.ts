import type { Prisma } from "@prisma/client";

import { getPrisma } from "@/lib/db/prisma";
import { clientWhere, resolveDataScope, type DataScope } from "@/lib/security/data-scope";
import {
  businessBrandIdFilter,
  loadBrandRestriction,
} from "@/lib/security/member-brand-access";
import type { TenantAccess } from "@/lib/security/tenant-access";
import type { ClientScopedAccess } from "@/lib/security/workspace-guard";

export type CustomerDatabaseSource = "database" | "unavailable";

export type CustomerListRow = {
  id: string;
  workspaceName: string;
  brandName: string | null;
  displayName: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  region: string | null;
  evidenceStatus: string;
  firstSeenAt: string | null;
  lastSeenAt: string | null;
  reservationCount: number;
  interactionCount: number;
  sourceCount: number;
};

export type CustomerDatabasePageData = {
  source: CustomerDatabaseSource;
  sourceLabel: string;
  globalView: boolean;
  query: string;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  customers: CustomerListRow[];
};

export type CustomerReservationRow = {
  id: string;
  reservationNumber: string;
  sourceSystem: string;
  accommodationCode: string | null;
  accommodationType: string | null;
  arrivalDate: string | null;
  departureDate: string | null;
  nights: number | null;
  adults: number | null;
  children: number | null;
  statusText: string | null;
  totalMinor: number | null;
  paidMinor: number | null;
  balanceMinor: number | null;
  currency: string;
  sourceUrl: string | null;
};

export type CustomerInteractionRow = {
  id: string;
  occurredAt: string | null;
  direction: string | null;
  channel: string;
  subject: string | null;
  snippet: string | null;
  sourceAccount: string | null;
  sourceUrl: string | null;
};

export type CustomerEvidenceRow = {
  id: string;
  sourceType: string;
  sourceSystem: string;
  sourceAccount: string | null;
  sourceRecordId: string | null;
  sourceDate: string | null;
  subject: string | null;
  sourceUrl: string | null;
};

export type CustomerDetailData =
  | {
      source: "database";
      sourceLabel: string;
      globalView: boolean;
      customer: {
        id: string;
        workspaceName: string;
        brandName: string | null;
        displayName: string | null;
        firstName: string | null;
        lastName: string | null;
        email: string | null;
        phone: string | null;
        addressLine1: string | null;
        addressLine2: string | null;
        city: string | null;
        region: string | null;
        postalCode: string | null;
        country: string | null;
        evidenceStatus: string;
        firstSeenAt: string | null;
        lastSeenAt: string | null;
        reservationCount: number;
        interactionCount: number;
        sourceCount: number;
        metadata: Prisma.JsonValue | null;
        reservations: CustomerReservationRow[];
        interactions: CustomerInteractionRow[];
        evidence: CustomerEvidenceRow[];
      };
    }
  | {
      source: "unavailable";
      sourceLabel: string;
      globalView: boolean;
    }
  | {
      source: "not_found";
      sourceLabel: string;
      globalView: boolean;
    };

const PAGE_SIZE = 50;

type CustomerQueryScope = DataScope & {
  brandWhere: ReturnType<typeof businessBrandIdFilter>;
  reservationWhere: { clientId?: { in: string[] }; businessBrandId?: { in: string[] } };
  evidenceWhere: Prisma.CustomerSourceEvidenceWhereInput;
};

async function resolveCustomerQueryScope(access: TenantAccess): Promise<CustomerQueryScope> {
  const scope = await resolveDataScope(access);
  const restriction =
    scope.kind === "db" && access.mode === "client_scoped"
      ? await loadBrandRestriction(access as ClientScopedAccess)
      : null;
  const brandWhere = businessBrandIdFilter(restriction);
  const reservationWhere = {
    ...clientWhere(scope.kind === "db" ? scope : { clientIds: [] }),
    ...businessBrandIdFilter(restriction),
  };
  const evidenceWhere: Prisma.CustomerSourceEvidenceWhereInput = {
    ...clientWhere(scope.kind === "db" ? scope : { clientIds: [] }),
    ...(restriction === null
      ? {}
      : {
          OR: [
            { customerReservationId: null },
            { customerReservation: { is: reservationWhere } },
          ],
        }),
  };
  return { ...scope, brandWhere, reservationWhere, evidenceWhere };
}

function day(value: Date | null | undefined): string | null {
  return value?.toISOString().slice(0, 10) ?? null;
}

function timestamp(value: Date | null | undefined): string | null {
  return value?.toISOString() ?? null;
}

function cleanQuery(value: string | undefined): string {
  return (value ?? "").trim().slice(0, 160);
}

export async function getCustomerDatabasePage(
  access: TenantAccess,
  rawQuery?: string,
  rawPage = 1,
): Promise<CustomerDatabasePageData> {
  const scope = await resolveCustomerQueryScope(access);
  const query = cleanQuery(rawQuery);
  const page = Math.max(1, Math.floor(rawPage || 1));

  if (scope.kind !== "db") {
    return {
      source: "unavailable",
      sourceLabel: scope.label,
      globalView: false,
      query,
      page,
      pageSize: PAGE_SIZE,
      total: 0,
      totalPages: 1,
      customers: [],
    };
  }

  const prisma = getPrisma();
  if (!prisma) {
    return {
      source: "unavailable",
      sourceLabel: "Customer database is not configured.",
      globalView: scope.clientIds === null,
      query,
      page,
      pageSize: PAGE_SIZE,
      total: 0,
      totalPages: 1,
      customers: [],
    };
  }

  const where: Prisma.CustomerProfileWhereInput = {
    ...clientWhere(scope),
    ...scope.brandWhere,
    ...(query
      ? {
          OR: [
            { displayName: { contains: query, mode: "insensitive" } },
            { email: { contains: query, mode: "insensitive" } },
            { phone: { contains: query, mode: "insensitive" } },
            { city: { contains: query, mode: "insensitive" } },
            { postalCode: { contains: query, mode: "insensitive" } },
            {
              reservations: {
                some: {
                  ...scope.reservationWhere,
                  reservationNumber: {
                    contains: query,
                    mode: "insensitive",
                  },
                },
              },
            },
          ],
        }
      : {}),
  };

  try {
    const total = await prisma.customerProfile.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);

    const rows = await prisma.customerProfile.findMany({
      where,
      include: {
        client: { select: { name: true } },
        _count: {
          select: {
            reservations: { where: scope.reservationWhere },
            interactions: { where: clientWhere(scope) },
            sourceEvidence: { where: scope.evidenceWhere },
          },
        },
      },
      orderBy: [{ lastSeenAt: "desc" }, { displayName: "asc" }],
      skip: (safePage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    });

    const brandIds = [...new Set(rows.flatMap((row) => row.businessBrandId ? [row.businessBrandId] : []))];
    const brands = brandIds.length
      ? await prisma.businessBrand.findMany({
          where: { id: { in: brandIds }, ...clientWhere(scope) },
          select: { id: true, name: true },
        })
      : [];
    const brandNames = new Map(brands.map((brand) => [brand.id, brand.name]));

    return {
      source: "database",
      sourceLabel:
        scope.clientIds === null
          ? "TAKATAK global customer intelligence — all workspaces."
          : Object.keys(scope.brandWhere).length > 0
            ? "Private customer intelligence — restricted to the active workspace and assigned brands."
            : "Private customer intelligence — restricted to the active workspace.",
      globalView: scope.clientIds === null,
      query,
      page: safePage,
      pageSize: PAGE_SIZE,
      total,
      totalPages,
      customers: rows.map((row) => ({
        id: row.id,
        workspaceName: row.client.name,
        brandName: row.businessBrandId ? brandNames.get(row.businessBrandId) ?? null : null,
        displayName: row.displayName,
        email: row.email,
        phone: row.phone,
        city: row.city,
        region: row.region,
        evidenceStatus: row.evidenceStatus,
        firstSeenAt: day(row.firstSeenAt),
        lastSeenAt: day(row.lastSeenAt),
        reservationCount: row._count.reservations,
        interactionCount: row._count.interactions,
        sourceCount: row._count.sourceEvidence,
      })),
    };
  } catch (error) {
    console.error(
      "[customer-data:list] Customer database query failed:",
      error instanceof Error ? error.message : "unknown error",
    );

    return {
      source: "unavailable",
      sourceLabel: "Customer data is temporarily unavailable.",
      globalView: scope.clientIds === null,
      query,
      page,
      pageSize: PAGE_SIZE,
      total: 0,
      totalPages: 1,
      customers: [],
    };
  }
}

export async function getCustomerDetailData(
  access: TenantAccess,
  customerId: string,
): Promise<CustomerDetailData> {
  const scope = await resolveCustomerQueryScope(access);

  if (scope.kind !== "db") {
    return {
      source: "unavailable",
      sourceLabel: scope.label,
      globalView: false,
    };
  }

  const prisma = getPrisma();
  if (!prisma) {
    return {
      source: "unavailable",
      sourceLabel: "Customer database is not configured.",
      globalView: scope.clientIds === null,
    };
  }

  try {
    const row = await prisma.customerProfile.findFirst({
      where: {
        id: customerId,
        ...clientWhere(scope),
        ...scope.brandWhere,
      },
      include: {
        client: { select: { name: true } },
        reservations: {
          where: scope.reservationWhere,
          orderBy: [{ arrivalDate: "desc" }, { reservationNumber: "desc" }],
          take: 250,
        },
        interactions: {
          where: clientWhere(scope),
          orderBy: [{ occurredAt: "desc" }, { createdAt: "desc" }],
          take: 250,
        },
        sourceEvidence: {
          where: scope.evidenceWhere,
          orderBy: [{ sourceDate: "desc" }, { createdAt: "desc" }],
          take: 250,
        },
        _count: {
          select: {
            reservations: { where: scope.reservationWhere },
            interactions: { where: clientWhere(scope) },
            sourceEvidence: { where: scope.evidenceWhere },
          },
        },
      },
    });

    if (!row) {
      return {
        source: "not_found",
        sourceLabel: "Customer record was not found in the permitted workspace.",
        globalView: scope.clientIds === null,
      };
    }

    const brand = row.businessBrandId
      ? await prisma.businessBrand.findFirst({
          where: { id: row.businessBrandId, ...clientWhere(scope) },
          select: { name: true },
        })
      : null;

    return {
      source: "database",
      sourceLabel:
        scope.clientIds === null
          ? "TAKATAK global customer intelligence — all workspaces."
          : Object.keys(scope.brandWhere).length > 0
            ? "Private customer intelligence — restricted to the active workspace and assigned brands."
            : "Private customer intelligence — restricted to the active workspace.",
      globalView: scope.clientIds === null,
      customer: {
        id: row.id,
        workspaceName: row.client.name,
        brandName: brand?.name ?? null,
        displayName: row.displayName,
        firstName: row.firstName,
        lastName: row.lastName,
        email: row.email,
        phone: row.phone,
        addressLine1: row.addressLine1,
        addressLine2: row.addressLine2,
        city: row.city,
        region: row.region,
        postalCode: row.postalCode,
        country: row.country,
        evidenceStatus: row.evidenceStatus,
        firstSeenAt: day(row.firstSeenAt),
        lastSeenAt: day(row.lastSeenAt),
        reservationCount: row._count.reservations,
        interactionCount: row._count.interactions,
        sourceCount: row._count.sourceEvidence,
        metadata: row.metadata,
        reservations: row.reservations.map((reservation) => ({
          id: reservation.id,
          reservationNumber: reservation.reservationNumber,
          sourceSystem: reservation.sourceSystem,
          accommodationCode: reservation.accommodationCode,
          accommodationType: reservation.accommodationType,
          arrivalDate: day(reservation.arrivalDate),
          departureDate: day(reservation.departureDate),
          nights: reservation.nights,
          adults: reservation.adults,
          children: reservation.children,
          statusText: reservation.statusText,
          totalMinor: reservation.totalMinor,
          paidMinor: reservation.paidMinor,
          balanceMinor: reservation.balanceMinor,
          currency: reservation.currency,
          sourceUrl: reservation.sourceUrl,
        })),
        interactions: row.interactions.map((interaction) => ({
          id: interaction.id,
          occurredAt: timestamp(interaction.occurredAt),
          direction: interaction.direction,
          channel: interaction.channel,
          subject: interaction.subject,
          snippet: interaction.snippet,
          sourceAccount: interaction.sourceAccount,
          sourceUrl: interaction.sourceUrl,
        })),
        evidence: row.sourceEvidence.map((evidence) => ({
          id: evidence.id,
          sourceType: evidence.sourceType,
          sourceSystem: evidence.sourceSystem,
          sourceAccount: evidence.sourceAccount,
          sourceRecordId: evidence.sourceRecordId,
          sourceDate: timestamp(evidence.sourceDate),
          subject: evidence.subject,
          sourceUrl: evidence.sourceUrl,
        })),
      },
    };
  } catch (error) {
    console.error(
      "[customer-data:detail] Customer database query failed:",
      error instanceof Error ? error.message : "unknown error",
    );

    return {
      source: "unavailable",
      sourceLabel: "Customer data is temporarily unavailable.",
      globalView: scope.clientIds === null,
    };
  }
}
