import { getHostingReadContext } from "@/lib/web-hosting/read-context";
import { SslCertificateCard } from "@/components/web-hosting/ssl-certificate-card";
import { WebHostingEmptyState } from "@/components/web-hosting/web-hosting-empty-state";
import { WebHostingHeader } from "@/components/web-hosting/web-hosting-header";
import { WebSourceBanner } from "@/components/web-hosting/source-banner";
import { getSslCertificatesData } from "@/lib/web-hosting/web-hosting-data";
import { accountSay } from "@/lib/dashboard/account-language";

export const dynamic = "force-dynamic";

export default async function SslPage() {
  const say = await accountSay();
  const context = await getHostingReadContext();
  const data = await getSslCertificatesData(...context);
  return (
    <div className="space-y-5">
      <WebHostingHeader
        title="SSL"
        subtitle={say("The SSL certificates that secure your websites, and their renewal dates.")}
      />
      <WebSourceBanner source={data.source} label={data.sourceLabel} />
      {data.certificates.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {data.certificates.map((c) => <SslCertificateCard key={c.id} cert={c} />)}
        </div>
      ) : (
        <WebHostingEmptyState title={say("No SSL certificates tracked")} description={say("SSL tracking rows appear here.")} />
      )}
    </div>
  );
}
