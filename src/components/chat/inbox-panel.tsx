"use client";

import { useWord } from "@/components/dashboard/use-word";
import Link from "next/link";

import { toggleChatWidgetAction } from "@/app/dashboard/growth/conversations/actions";
import { CopySnippet } from "@/components/growth/copy-snippet";
import { GrowthKpi } from "@/components/growth/growth-header";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import type { InboxSnapshot } from "@/lib/chat/service";

import { CreateWidgetForm } from "./create-widget-form";

export function InboxPanel({
  data,
  canManage,
  origin,
  status,
}: {
  data: InboxSnapshot;
  canManage: boolean;
  origin: string;
  status: "open" | "closed";
}) {
  const w = useWord();
  return (
    <div className="space-y-6">
      <section className="grid grid-cols-3 gap-3">
        <GrowthKpi label={w("Conversations ouvertes · Open")} value={String(data.totals.open)} />
        <GrowthKpi label={w("Messages non lus · Unread")} value={String(data.totals.unread)} />
        <GrowthKpi label={w("Nouvelles aujourd’hui · New today")} value={String(data.totals.today)} />
      </section>

      <Card>
        <CardHeader
          title={w("Boîte de réception · Inbox")}
          subtitle={w("Conversations du clavardage du site ; vos réponses s’affichent chez le visiteur en quelques secondes · Replies appear in the visitor's chat bubble within seconds.")}
          action={
            <div className="flex gap-2 text-xs font-medium">
              <Link href="?status=open" className={status === "open" ? "text-indigo-700" : "text-slate-500 hover:text-slate-800"}>
                {w("Ouvertes · Open")}
              </Link>
              <Link href="?status=closed" className={status === "closed" ? "text-indigo-700" : "text-slate-500 hover:text-slate-800"}>
                {w("Fermées · Closed")}
              </Link>
            </div>
          }
        />
        <CardBody className="p-0">
          {data.conversations.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              {data.widgets.length === 0
                ? w("Créez un clavardage ci-dessous et installez-le sur le site pour recevoir des messages · Create a chat below and install it on the website.")
                : status === "open"
                  ? w("Aucune conversation ouverte · No open conversations.")
                  : w("Aucune conversation fermée · No closed conversations.")}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {data.conversations.map((c) => (
                <li key={c.id}>
                  <Link href={`/dashboard/growth/conversations/${c.id}`} className="flex flex-wrap items-center gap-3 px-5 py-3 hover:bg-slate-50">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900">
                        {c.visitorName ?? w("Visiteur du site · Website visitor")}{" "}
                        <span className="text-xs font-normal text-slate-400">· {c.widgetName}</span>
                      </p>
                      <p className="truncate text-xs text-slate-600">{c.preview ?? "—"}</p>
                    </div>
                    {c.leadId ? <Badge tone="success">{w("Prospect · Lead")}</Badge> : null}
                    {c.unread > 0 ? <Badge tone="danger">{w(`${c.unread} nouveau${c.unread > 1 ? "x" : ""} · ${c.unread} new`)}</Badge> : null}
                    <span className="text-xs text-slate-400">{c.lastMessageAt.toLocaleString("fr-CA", { dateStyle: "medium", timeStyle: "short" })}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader
          title={w("Clavardages du site · Chat widgets")}
          subtitle={w("Un par site ; la bulle ne fonctionne que sur le domaine pour lequel elle a été créée · One per website, locked to its domain.")}
        />
        <CardBody className="space-y-4">
          {data.widgets.map((widget) => (
            <div key={widget.id} className="space-y-2 rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-slate-900">{widget.name}</p>
                <span className="text-xs text-slate-500">{widget.domains.join(", ")}</span>
                <Badge tone={widget.active ? "success" : "muted"}>{widget.active ? w("En ligne · Live") : w("En pause · Paused")}</Badge>
                <span className="text-xs text-slate-400">{w(`${widget.open} ouverte${widget.open > 1 ? "s" : ""} · ${widget.open} open`)}</span>
                {canManage ? (
                  <form action={toggleChatWidgetAction} className="ml-auto">
                    <input type="hidden" name="widgetId" value={widget.id} />
                    <input type="hidden" name="active" value={widget.active ? "false" : "true"} />
                    <button className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700">{widget.active ? w("Mettre en pause · Pause") : w("Reprendre · Resume")}</button>
                  </form>
                ) : null}
              </div>
              <CopySnippet code={`<script defer src="${origin}/takatak-chat.js" data-widget="${widget.publicKey}"></script>`} />
            </div>
          ))}
          {canManage ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-4">
              <p className="mb-3 text-sm font-semibold text-slate-900">{w("Nouveau clavardage · New chat widget")}</p>
              <CreateWidgetForm brands={data.brands} />
            </div>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}
