"use client";

import * as React from "react";
import { AlertTriangle, AlertCircle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { generateUUID } from "@/lib/utils/uuid";

export type ConfirmVariant = "danger" | "warning" | "info" | "default";

export interface ConfirmDialogOptions {
  title: string;
  description: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
  icon?: React.ComponentType<{ className?: string }>;
  details?: React.ReactNode;
}

export interface ConfirmDialogProps extends ConfirmDialogOptions {
  isOpen: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  className?: string;
}

interface ActiveConfirmState extends ConfirmDialogOptions {
  id: string;
  resolve: (value: boolean) => void;
}

type ConfirmListener = (state: ActiveConfirmState | null) => void;

let activeConfirm: ActiveConfirmState | null = null;
const listeners = new Set<ConfirmListener>();

function notify() {
  listeners.forEach((listener) => listener(activeConfirm));
}

/**
 * Imperative helper to display a sleek confirmation modal.
 * Resolves to `true` if the user confirms, `false` if cancelled.
 */
export function confirmModal(options: ConfirmDialogOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    // If a dialog is already open, resolve it as cancelled first
    if (activeConfirm) {
      activeConfirm.resolve(false);
    }

    const id = generateUUID();
    activeConfirm = {
      ...options,
      id,
      resolve: (result: boolean) => {
        resolve(result);
        activeConfirm = null;
        notify();
      },
    };
    notify();
  });
}

/**
 * React hook for requesting confirmations in components.
 */
export function useConfirm() {
  const confirm = React.useCallback((options: ConfirmDialogOptions) => {
    return confirmModal(options);
  }, []);

  return { confirm };
}

/**
 * Presentational Confirmation Dialog Component
 */
export function ConfirmDialog({
  isOpen,
  onConfirm,
  onCancel,
  title,
  description,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "warning",
  icon: CustomIcon,
  details,
  className,
}: ConfirmDialogProps) {
  const cancelBtnRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!isOpen) return;

    // Focus cancel button by default for safety
    const timer = setTimeout(() => {
      cancelBtnRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCancel();
      }
    };

    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      clearTimeout(timer);
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const isDanger = variant === "danger";
  const isWarning = variant === "warning";

  const IconComponent =
    CustomIcon || (isDanger ? AlertTriangle : isWarning ? AlertCircle : Info);

  const iconStyles = isDanger
    ? "bg-rose-500/10 border-rose-500/25 text-rose-400 shadow-rose-500/10"
    : isWarning
      ? "bg-amber-500/10 border-amber-500/25 text-amber-400 shadow-amber-500/10"
      : "bg-blue-500/10 border-blue-500/25 text-blue-400 shadow-blue-500/10";

  const borderGlow = isDanger
    ? "border-rose-500/20 shadow-rose-950/20"
    : isWarning
      ? "border-amber-500/20 shadow-amber-950/20"
      : "border-blue-500/20 shadow-blue-950/20";

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
        onClick={onCancel}
      />

      {/* Dialog Card */}
      <div
        className={cn(
          "relative z-[71] w-full max-w-md rounded-2xl border bg-[#12151b]/98 p-6 shadow-2xl backdrop-blur-2xl transition-all animate-in zoom-in-95 duration-200 my-auto",
          borderGlow,
          className
        )}
      >
        <div className="flex items-start gap-4">
          {/* Accent Icon Badge */}
          <div
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border shadow-lg transition-transform duration-200",
              iconStyles
            )}
          >
            <IconComponent className="h-5 w-5" />
          </div>

          {/* Header Content */}
          <div className="flex-1 min-w-0 pr-6">
            <h3
              id="confirm-dialog-title"
              className="text-base font-semibold text-white tracking-tight leading-snug"
            >
              {title}
            </h3>
            <div
              id="confirm-dialog-description"
              className="mt-1.5 text-xs text-slate-300 leading-relaxed"
            >
              {description}
            </div>
          </div>

          {/* Dismiss (X) */}
          <button
            type="button"
            onClick={onCancel}
            className="absolute top-5 right-5 rounded-lg p-1.5 text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close confirmation dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Optional Contextual Details Box */}
        {details && (
          <div className="mt-4 p-3 rounded-xl border border-white/[0.08] bg-[#0c0f13] text-[11px] text-slate-300 leading-relaxed break-words font-mono">
            {details}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-6 flex items-center justify-end gap-2.5 pt-4 border-t border-white/[0.08]">
          <Button
            ref={cancelBtnRef}
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            className="h-8.5 px-3.5 text-xs font-medium border-white/10 text-slate-300 hover:text-white hover:bg-white/[0.06]"
          >
            {cancelText}
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={onConfirm}
            className={cn(
              "h-8.5 px-4 text-xs font-medium text-white shadow-sm transition-all",
              isDanger
                ? "bg-rose-600 hover:bg-rose-500 border border-rose-500/30 shadow-rose-950/40"
                : isWarning
                  ? "bg-amber-600 hover:bg-amber-500 border border-amber-500/30 shadow-amber-950/40"
                  : "bg-blue-600 hover:bg-blue-500 border border-blue-500/30 shadow-blue-950/40"
            )}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Global Container that renders the active confirmation modal.
 * Place in RootLayout alongside ToastContainer.
 */
export function ConfirmContainer() {
  const [state, setState] = React.useState<ActiveConfirmState | null>(activeConfirm);

  React.useEffect(() => {
    listeners.add(setState);
    return () => {
      listeners.delete(setState);
    };
  }, []);

  if (!state) return null;

  return (
    <ConfirmDialog
      isOpen={true}
      title={state.title}
      description={state.description}
      confirmText={state.confirmText}
      cancelText={state.cancelText}
      variant={state.variant}
      icon={state.icon}
      details={state.details}
      onConfirm={() => state.resolve(true)}
      onCancel={() => state.resolve(false)}
    />
  );
}

