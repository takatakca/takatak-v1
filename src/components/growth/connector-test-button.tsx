"use client";

import { useState, useTransition } from "react";

import { testConnectorAction } from "@/app/dashboard/growth/connectors/actions";

/** Runs one real connection test and shows the result on the card. */
export function ConnectorTestButton({ connectorKey, fr }: { connectorKey: string; fr?: boolean }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; detail: string } | null>(null);
  return (
    <span className="inline-flex flex-col gap-1">
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => setResult(await testConnectorAction(connectorKey)))}
        className="inline-flex min-h-10 items-center text-indigo-600 hover:text-indigo-800 disabled:opacity-50"
      >
        {pending ? "…" : fr === false ? "Test connection" : "Tester la connexion · Test connection"}
      </button>
      {result ? (
        <span role="status" className={result.ok ? "text-emerald-700" : "text-red-700"}>
          {result.ok ? "✓ " : "✗ "}
          {result.detail}
        </span>
      ) : null}
    </span>
  );
}
