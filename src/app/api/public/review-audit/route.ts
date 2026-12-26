import type { UiLanguage } from "@/lib/website/i18n";
import { NextResponse } from "next/server";

import { readBoundedText } from "@/lib/http/read-bounded-text";
import { createFixedWindowLimiter, hashedClientKey } from "@/lib/security/fixed-window-limiter";

import {
  parseGooglePlaces,
  parseOsmPlaces,
  parsePhotonPlaces,
  scoreLiveAudit,
  type LiveAuditPlace,
} from "@/lib/reputation/review-audit-live";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Audit avis instantané : le visiteur met le nom de sa compagnie et reçoit
 * ses résultats tout de suite (score, note, avis, problèmes, actions).
 * Aucun courriel, aucun compte, aucun paiement avant les résultats.
 *
 * Sources en direct, dans l'ordre :
 * 1. Google Places API (New) si une clé serveur est configurée
 *    (GOOGLE_PLACES_API_KEY, sinon GOOGLE_MAPS_API_KEY, sinon la clé
 *    Routes existante — si Places n'y est pas activé, on retombe en 2).
 * 2. Annuaire public OpenStreetMap (Nominatim), sans clé : fiche réelle,
 *    adresse, catégorie, site/téléphone/heures quand ils sont publiés.
 * La clé ne quitte jamais le serveur et n'est jamais renvoyée au client.
 */

const RATE_WINDOW_MS = 60_000;
const CACHE_TTL_MS = 10 * 60_000;
const CACHE_MAX_ENTRIES = 500;
const MAX_BODY_BYTES = 8_192;

// Autocomplete fires on each typing pause, so it has its own, larger allowance:
// it must not use up the visitor's audits.
const searchLimiter = createFixedWindowLimiter({ windowMs: RATE_WINDOW_MS, max: 60 });
const auditLimiter = createFixedWindowLimiter({ windowMs: RATE_WINDOW_MS, max: 12 });
const cache = new Map<string, { at: number; payload: unknown }>();

function remember(key: string, payload: unknown): void {
  cache.delete(key);
  cache.set(key, { at: Date.now(), payload });
  while (cache.size > CACHE_MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
}

async function readInput(request: Request): Promise<{ language?: unknown; company?: unknown; city?: unknown } | null> {
  const raw = await readBoundedText(request, MAX_BODY_BYTES);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

async function fetchGooglePlaces(query: string, language: UiLanguage): Promise<LiveAuditPlace[]> {
  const apiKey =
    process.env.GOOGLE_PLACES_API_KEY?.trim() ||
    process.env.GOOGLE_MAPS_API_KEY?.trim() ||
    process.env.GOOGLE_MAPS_ROUTES_API_KEY?.trim();
  if (!apiKey) return [];
  const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask":
        "places.id,places.displayName,places.formattedAddress,places.rating," +
        "places.userRatingCount,places.googleMapsUri,places.websiteUri," +
        "places.nationalPhoneNumber,places.primaryTypeDisplayName," +
        "places.regularOpeningHours,places.businessStatus,places.reviews,places.photos",
    },
    body: JSON.stringify({
      textQuery: query,
      languageCode: language,
      regionCode: "CA",
      maxResultCount: 5,
    }),
    signal: AbortSignal.timeout(6_000),
  });
  if (!response.ok) return [];
  return parseGooglePlaces(await response.json().catch(() => null), language);
}

async function fetchOsmPlaces(query: string, language: UiLanguage): Promise<LiveAuditPlace[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", "5");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("extratags", "1");
  url.searchParams.set("countrycodes", "ca");
  const response = await fetch(url, {
    headers: {
      "User-Agent": "TAKATAK audit avis instantane (https://takatak.ca/audit)",
      "Accept-Language": `${language}-CA,${language};q=0.9`,
    },
    signal: AbortSignal.timeout(4_000),
  });
  if (!response.ok) return [];
  return parseOsmPlaces(await response.json().catch(() => null));
}

async function fetchPhotonPlaces(query: string, language: UiLanguage): Promise<LiveAuditPlace[]> {
  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "5");
  url.searchParams.set("lang", language);
  const response = await fetch(url, {
    headers: { "User-Agent": "TAKATAK audit avis instantane (https://takatak.ca/audit)" },
    signal: AbortSignal.timeout(4_000),
  });
  if (!response.ok) return [];
  return parsePhotonPlaces(await response.json().catch(() => null));
}

async function searchPlaces(query: string, language: UiLanguage): Promise<LiveAuditPlace[]> {
  const settled = await Promise.allSettled([
    fetchGooglePlaces(query, language),
    fetchPhotonPlaces(query, language),
    fetchOsmPlaces(query, language),
  ]);
  const lists = settled.map((r) => (r.status === "fulfilled" ? r.value : []));
  // Merge sources, Google first (real rating/count/photo), dedupe by name+address.
  const seen = new Set<string>(); const merged: LiveAuditPlace[] = [];
  for (const list of lists) for (const place of list) {
    const key = `${place.name.toLowerCase()}|${(place.address ?? "").toLowerCase()}`;
    if (!seen.has(key)) { seen.add(key); merged.push(place); }
  }
  return merged.slice(0, 5);
}

function suggestion(place: LiveAuditPlace) {
  return {
    name: place.name, address: place.address, category: place.category,
    rating: place.rating, reviewCount: place.reviewCount, source: place.source,
    photoUrl: place.photoName
      ? `/api/public/review-audit/photo?name=${encodeURIComponent(place.photoName)}`
      : null,
  };
}

/** Autocomplete as-you-type (RepVive-style): real businesses, rating, count. */
export async function GET(request: Request) {
  if (!searchLimiter.allow(hashedClientKey(request.headers, "review-audit-search"))) {
    return NextResponse.json({ ok: false, suggestions: [] }, { status: 429, headers: { "Cache-Control": "no-store" } });
  }
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 160);
  const langParam = url.searchParams.get("language");
  const language: UiLanguage = langParam === "en" || langParam === "es" ? langParam : "fr";
  if (q.length < 2) return NextResponse.json({ ok: true, suggestions: [] }, { headers: { "Cache-Control": "no-store" } });
  const places = await searchPlaces(q, language);
  return NextResponse.json(
    { ok: true, suggestions: places.map(suggestion) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: Request) {
  if (!auditLimiter.allow(hashedClientKey(request.headers, "review-audit"))) {
    return NextResponse.json(
      { ok: false, error: "Trop de recherches en peu de temps. Réessayez dans une minute." },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  const body = await readInput(request);
  const language = body?.language === "en" || body?.language === "es" ? body.language : "fr";
  const company = typeof body?.company === "string" ? body.company.trim().slice(0, 160) : "";
  const city = typeof body?.city === "string" ? body.city.trim().slice(0, 80) : "";
  if (company.length < 2) {
    return NextResponse.json(
      { ok: false, error: "Mettez le nom de votre compagnie pour voir vos résultats tout de suite." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const query = city ? `${company} ${city}` : company;
  const cacheKey = `${language}:${query.toLocaleLowerCase(language)}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return NextResponse.json(cached.payload, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  let places: LiveAuditPlace[] = await searchPlaces(query, language);

  if (places.length === 0) {
    // Jamais un cul-de-sac : résultats immédiats quand même, avec la fiche
    // Google exacte en direct (carte + lien) et les actions de base.
    // Aucune note inventée : rating/reviewCount restent null.
    places = [
      {
        source: "google_search",
        name: company,
        address: city || null,
        category: null,
        rating: null,
        reviewCount: null,
        website: null,
        phone: null,
        googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
        businessStatus: null,
        hasHours: false,
        reviews: [],
      },
    ];
  }

  const [place, ...alternatives] = places;
  const payload = {
    ok: true,
    fetchedAt: new Date().toISOString(),
    place,
    audit: scoreLiveAudit(place, language),
    alternatives: alternatives.slice(0, 4).map((alt) => ({
      name: alt.name,
      address: alt.address,
      rating: alt.rating,
      reviewCount: alt.reviewCount,
    })),
  };
  remember(cacheKey, payload);
  return NextResponse.json(payload, { headers: { "Cache-Control": "no-store" } });
}
