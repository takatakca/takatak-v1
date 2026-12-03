import { SocialReportingView } from "@/components/social/reports/social-reporting-view";
import { getSocialShellBilling } from "@/lib/billing/social/billing-banner";
import { SOCIAL_BILLING_HREF } from "@/lib/billing/social/billing-banner-policy";
import { requireWorkspacePermission } from "@/lib/security/workspace-guard";
import { creditsFor, TAKBOT_MODES } from "@/lib/takbot/catalog";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const say = await accountSay();
  return { title: say("Rapports · Reporting"), robots: { index: false, follow: false } };
}

export default async function SocialReportsPage() {
  const access = await requireWorkspacePermission(
    "view_social",
    "/dashboard/social/reports",
  );
  const billing = await getSocialShellBilling(access.activeClientId);
  const reportsUnlocked = billing?.reports ?? false;

  const research = TAKBOT_MODES.find((mode) => mode.key === "research");

  return (
    <SocialReportingView
      reportsUnlocked={reportsUnlocked}
      billingHref={SOCIAL_BILLING_HREF}
      researchCredits={research ? creditsFor(research) : 2}
    />
  );
}
