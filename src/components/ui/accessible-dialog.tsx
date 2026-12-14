"use client";

import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";

type DialogRole = "dialog" | "alertdialog";

type AccessibleDialogProps = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  role?: DialogRole;
  ariaLabel?: string;
  labelledBy?: string;
  describedBy?: string;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  overlayClassName?: string;
  backdropClassName?: string;
  panelClassName?: string;
};

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type=\"hidden\"])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex=\"-1\"])",
  "[contenteditable=\"true\"]",
].join(",");

let bodyLockCount = 0;
let bodyOverflowBeforeDialogs = "";

function lockBodyScroll() {
  if (bodyLockCount === 0) {
    bodyOverflowBeforeDialogs = document.body.style.overflow;
  }
  bodyLockCount += 1;
  document.body.style.overflow = "hidden";

  return () => {
    bodyLockCount = Math.max(0, bodyLockCount - 1);
    if (bodyLockCount === 0) {
      document.body.style.overflow = bodyOverflowBeforeDialogs;
      bodyOverflowBeforeDialogs = "";
    }
  };
}

function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((element) => {
    if (element.getAttribute("aria-hidden") === "true") return false;
    if (element.tabIndex < 0) return false;
    return element.getClientRects().length > 0;
  });
}

/**
 * Shared modal primitive for TAKATAK surfaces.
 *
 * It deliberately owns only accessibility mechanics and portal structure:
 * focus entry/trap/restore, Escape, body scroll lock, inert background, and a
 * non-focusable backdrop. Callers keep their visual design in className props.
 */
export function AccessibleDialog({
  open,
  onClose,
  children,
  role = "dialog",
  ariaLabel,
  labelledBy,
  describedBy,
  closeOnEscape = true,
  closeOnBackdrop = true,
  overlayClassName = "",
  backdropClassName = "",
  panelClassName = "",
}: AccessibleDialogProps) {
  const [portalNode, setPortalNode] = useState<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  const escapeEnabledRef = useRef(closeOnEscape);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    escapeEnabledRef.current = closeOnEscape;
  }, [closeOnEscape]);

  useEffect(() => {
    if (!open) {
      setPortalNode(null);
      return;
    }

    const node = document.createElement("div");
    node.dataset.takatakDialogPortal = "true";
    document.body.appendChild(node);
    setPortalNode(node);

    return () => {
      node.remove();
    };
  }, [open]);

  useEffect(() => {
    if (!open || !portalNode) return;

    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const inertStates = Array.from(document.body.children)
      .filter((element): element is HTMLElement => element instanceof HTMLElement && element !== portalNode)
      .map((element) => ({ element, inert: element.inert }));

    for (const { element } of inertStates) {
      element.inert = true;
    }

    const unlockBody = lockBodyScroll();
    const panel = panelRef.current;
    const focusable = panel ? focusableElements(panel) : [];
    const markedInitial = panel?.querySelector<HTMLElement>("[data-dialog-initial-focus]") ?? null;
    const initialFocus =
      (markedInitial && focusable.includes(markedInitial) ? markedInitial : focusable[0]) ??
      panel;

    const frame = window.requestAnimationFrame(() => {
      initialFocus?.focus({ preventScroll: true });
    });

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !escapeEnabledRef.current) return;
      event.preventDefault();
      closeRef.current();
    };
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleEscape);
      unlockBody();

      for (const { element, inert } of inertStates) {
        if (element.isConnected) element.inert = inert;
      }

      if (previouslyFocused?.isConnected) {
        window.requestAnimationFrame(() => {
          previouslyFocused.focus({ preventScroll: true });
        });
      }
    };
  }, [open, portalNode]);

  if (!open || !portalNode) return null;

  function handlePanelKeyDown(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;

    const panel = panelRef.current;
    if (!panel) return;

    const focusable = focusableElements(panel);
    if (focusable.length === 0) {
      event.preventDefault();
      panel.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement;

    if (event.shiftKey && (active === first || !panel.contains(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !panel.contains(active))) {
      event.preventDefault();
      first.focus();
    }
  }

  return createPortal(
    <div className={overlayClassName} data-accessible-dialog-root>
      <div
        aria-hidden="true"
        className={backdropClassName}
        data-accessible-dialog-backdrop
        onMouseDown={() => {
          if (closeOnBackdrop) closeRef.current();
        }}
      />
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={panelClassName}
        data-accessible-dialog-panel
        onKeyDown={handlePanelKeyDown}
      >
        {children}
      </div>
    </div>,
    portalNode,
  );
}
