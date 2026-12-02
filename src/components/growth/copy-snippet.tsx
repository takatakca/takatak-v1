"use client";

import { useWord } from "@/components/dashboard/use-word";
import { useState } from "react";

export function CopySnippet({
  code,
  label = "Copy code",
  hint = "Paste before </body> on the website",
}: {
  code: string;
  label?: string;
  hint?: string;
}) {
  const w = useWord();
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold text-slate-600">{w(hint)}</p>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              setCopied(false);
            }
          }}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-indigo-300"
        >
          {copied ? w("Copied") : label}
        </button>
      </div>
      <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all font-mono text-[11px] leading-4 text-slate-700">{code}</pre>
    </div>
  );
}
