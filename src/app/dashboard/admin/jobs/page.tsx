import { AdminAccessBanner } from "@/components/admin/admin-access-banner";
import { AdminBoundaryWarning } from "@/components/admin/admin-boundary-warning";
import { AdminHeader } from "@/components/admin/admin-header";
import { AdminSourceBanner } from "@/components/admin/source-banner";
import { JobStatusCard } from "@/components/admin/job-status-card";
import { HourlySchedulerActivityCard } from "@/components/admin/hourly-scheduler-activity";
import { getAdminJobsData } from "@/lib/admin/admin-data";
import { getDashboardLanguage } from "@/lib/dashboard/language";
import { getPrisma } from "@/lib/db/prisma";
import { loadHourlySchedulerActivity } from "@/lib/ops/hourly-scheduler-activity";
import { requireAdminAccess } from "@/lib/security/guard";

export const dynamic = "force-dynamic";

export default async function AdminJobsPage() {
  const access = await requireAdminAccess();
  const prisma = access.enforced ? getPrisma() : null;
  const [language, data, activity] = await Promise.all([
    getDashboardLanguage(access.profileId),
    getAdminJobsData(),
    prisma ? loadHourlySchedulerActivity(prisma).catch(() => null) : null,
  ]);
  const fr = language === "fr";
  return (
    <div className="space-y-5">
      <AdminHeader
        title={fr ? "Suivi des tâches" : "Jobs Monitor"}
        subtitle={
          fr
            ? "État des tâches et résultats du planificateur."
            : "Job status and scheduler results."
        }
      />
      <AdminAccessBanner enforced={access.enforced} role={access.role} />
      <HourlySchedulerActivityCard rows={activity} fr={fr} />
      <AdminSourceBanner source={data.source} label={data.sourceLabel} />
      <div className="grid gap-3 sm:grid-cols-2">
        {data.jobs.map((j) => <JobStatusCard key={j.id} job={j} />)}
      </div>
      <AdminBoundaryWarning />
    </div>
  );
}
