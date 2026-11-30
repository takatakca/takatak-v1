import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/saas/empty-state";

export function LeadsEmptyState({ title, description, icon }: { title: ReactNode; description: ReactNode; icon?: LucideIcon }) {
  return <EmptyState title={title} description={description} icon={icon} />;
}
