import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { AccountText } from "@/components/dashboard/account-text";
import { Card, CardBody, CardHeader } from "@/components/ui/card";

/**
 * Quick actions that all lead somewhere real (no "Coming soon" buttons).
 * Labels are fixed "français · English" texts shown in the account's language.
 */
export function QuickLinks({
  links,
  subtitle = "Allez directement à chaque partie de cet espace. · Go straight to each part of this space.",
}: {
  links: ReadonlyArray<{ label: string; href: string }>;
  subtitle?: string;
}) {
  return (
    <Card>
      <CardHeader title={<AccountText text="Actions rapides · Quick Actions" />} subtitle={<AccountText text={subtitle} />} />
      <CardBody className="flex flex-wrap gap-2">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-200 transition hover:bg-blue-50 hover:ring-blue-200"
          >
            <AccountText text={link.label} /> <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
        ))}
      </CardBody>
    </Card>
  );
}
