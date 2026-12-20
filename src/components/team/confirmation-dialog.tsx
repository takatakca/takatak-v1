"use client";

import { useWord } from "@/components/dashboard/use-word";

import { AlertTriangle, Loader2, X } from "lucide-react";

import { useDashboardLanguage } from "@/components/layout/dashboard-language";
import { AccessibleDialog } from "@/components/ui/accessible-dialog";

type ConfirmationDialogProps = {
  open: boolean;
  title: string;
  description: string;
  loading?: boolean;
  proceedLabel?: string;
  onCancel: () => void;
  onProceed: () => void;
};

export function ConfirmationDialog({
  open,
  title,
  description,
  loading = false,
  proceedLabel,
  onCancel,
  onProceed,
}: ConfirmationDialogProps) {
  const w = useWord();
  const fr = useDashboardLanguage() === "fr";
  if (!open) {
    return null;
  }

  return (
    <AccessibleDialog
      open={open}
      onClose={onCancel}
      role="alertdialog"
      labelledBy="confirmation-dialog-title"
      describedBy="confirmation-dialog-description"
      closeOnEscape={!loading}
      closeOnBackdrop={!loading}
      overlayClassName="fixed inset-0 z-[100] flex items-center justify-center p-4"
      backdropClassName="absolute inset-0 animate-[takatak-confirm-backdrop_180ms_ease-out] bg-slate-950/55 backdrop-blur-sm"
      panelClassName="relative z-10 w-full max-w-md animate-[takatak-confirm-panel_220ms_cubic-bezier(0.16,1,0.3,1)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_30px_80px_-24px_rgba(15,23,42,0.55)]"
    >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-700">
              <AlertTriangle
                aria-hidden="true"
                className="h-5 w-5"
              />
            </div>

            <div>
              <h2
                id="confirmation-dialog-title"
                className="text-lg font-semibold text-slate-950"
              >
                {w(title)}
              </h2>

              <p
                id="confirmation-dialog-description"
                className="mt-2 text-sm leading-6 text-slate-600"
              >
                {w(description)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label={fr ? "Fermer la confirmation" : "Close confirmation"}
            className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X
              aria-hidden="true"
              className="h-5 w-5"
            />
          </button>
        </header>

        <footer className="flex justify-end gap-3 bg-slate-50 px-6 py-4">
          <button
            type="button"
            data-dialog-initial-focus
            onClick={onCancel}
            disabled={loading}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {fr ? "Annuler" : "Cancel"}
          </button>

          <button
            type="button"
            onClick={onProceed}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <Loader2
                aria-hidden="true"
                className="h-4 w-4 animate-spin"
              />
            ) : null}

            {loading ? (fr ? "Traitement…" : "Processing…") : (proceedLabel ?? (fr ? "Continuer" : "Proceed"))}
          </button>
        </footer>
      <style jsx global>{`
        @keyframes takatak-confirm-backdrop {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes takatak-confirm-panel {
          from {
            opacity: 0;
            transform: translateY(18px) scale(0.96);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          [role="alertdialog"],
          [data-accessible-dialog-backdrop] {
            animation-duration: 1ms !important;
          }
        }
      `}</style>
    </AccessibleDialog>
  );
}