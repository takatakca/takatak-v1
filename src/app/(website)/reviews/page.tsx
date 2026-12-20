import type { Metadata } from "next";
import { ReviewProductPage } from "@/components/reputation/website/review-product-page";
import { ReviewAuditInstant } from "@/components/reputation/website/review-audit-instant";

export const metadata: Metadata = {
  title: "Avis et réputation TAKATAK",
  description:
    "Bring customer feedback into your TAKATAK workspace. Manage reviews, review requests, authorized imports and AI-assisted replies across your business locations.",
  alternates: { canonical: "https://review.takatak.ca/" },
};

export default function ReviewsProductPage() {
  return (
    <>
      <section className="bg-[#060D1F] px-4 pb-16 pt-10 sm:px-6">
        <ReviewAuditInstant />
      </section>
      <ReviewProductPage />
    </>
  );
}
