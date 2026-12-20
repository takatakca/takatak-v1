export type InboxKind = "private" | "comment" | "review";

export type InboxThread = {
  id: string;
  senderName: string;
  senderImageUrl: string | null;
  platform: string;
  kind: InboxKind;
  preview: string;
  body: string;
  occurredAt: string;
  unread: boolean;
  unresolved: boolean;
  /** Reviews only: star rating (1–5), the published reply, and where to answer it. */
  rating?: number | null;
  reply?: string | null;
  locationTitle?: string | null;
  replyHref?: string | null;
};

export type InboxReadState = "ready" | "selection_required" | "brand_unresolved" | "unavailable";

export type InboxPageData = {
  state: InboxReadState;
  /** True when this brand has no active ReviewProfile ↔ Google location mapping yet. */
  mappingRequired: boolean;
  connectedPlatforms: string[];
  attentionPlatforms: string[];
  threads: InboxThread[];
};
