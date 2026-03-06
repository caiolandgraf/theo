// =============================================================================
// Theo — Toast Container
// Animated toast notifications anchored to the bottom-right corner
// =============================================================================

import {
    AlertTriangle,
    CheckCircle2,
    Info,
    X,
    XCircle,
} from "lucide-react";
import { useEffect, useRef } from "react";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { ToastMessage } from "@/types";

// ---------------------------------------------------------------------------
// Icon map
// ---------------------------------------------------------------------------

const TOAST_ICONS: Record<ToastMessage["type"], React.ReactNode> = {
  success: <CheckCircle2 size={16} />,
  error: <XCircle size={16} />,
  warning: <AlertTriangle size={16} />,
  info: <Info size={16} />,
};

const TOAST_COLORS: Record<ToastMessage["type"], string> = {
  success: "var(--color-success)",
  error: "var(--color-error)",
  warning: "var(--color-warning)",
  info: "var(--color-info)",
};

const DEFAULT_DURATION_MS = 4000;

// ---------------------------------------------------------------------------
// Single Toast
// ---------------------------------------------------------------------------

function Toast({ toast }: { toast: ToastMessage }) {
  const removeToast = useWorkspaceStore((s) => s.removeToast);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const itemRef = useRef<HTMLDivElement | null>(null);

  const duration = toast.durationMs ?? DEFAULT_DURATION_MS;

  // Auto-dismiss
  useEffect(() => {
    if (duration <= 0) return;

    timerRef.current = setTimeout(() => {
      dismiss();
    }, duration);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast.id, duration]);

  // Animate in
  useEffect(() => {
    const el = itemRef.current;
    if (!el) return;

    // Start from below and transparent
    el.style.transform = "translateY(12px)";
    el.style.opacity = "0";

    requestAnimationFrame(() => {
      el.style.transition =
        "transform 200ms cubic-bezier(0.34,1.56,0.64,1), opacity 150ms ease";
      el.style.transform = "translateY(0)";
      el.style.opacity = "1";
    });
  }, []);

  function dismiss() {
    const el = itemRef.current;
    if (!el) {
      removeToast(toast.id);
      return;
    }

    el.style.transition =
      "transform 160ms ease-in, opacity 160ms ease-in, max-height 200ms ease-in, margin 200ms ease-in, padding 200ms ease-in";
    el.style.transform = "translateX(20px)";
    el.style.opacity = "0";
    el.style.maxHeight = "0";
    el.style.overflow = "hidden";

    const current = el.offsetHeight;
    el.style.maxHeight = `${current}px`;

    requestAnimationFrame(() => {
      el.style.maxHeight = "0";
    });

    setTimeout(() => removeToast(toast.id), 200);
  }

  const accentColor = TOAST_COLORS[toast.type];

  return (
    <div
      ref={itemRef}
      className={`toast toast-${toast.type}`}
      style={{
        willChange: "transform, opacity",
      }}
    >
      {/* Left accent icon */}
      <div
        style={{
          color: accentColor,
          flexShrink: 0,
          marginTop: "1px",
          display: "flex",
          alignItems: "flex-start",
        }}
      >
        {TOAST_ICONS[toast.type]}
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="toast-title">{toast.title}</div>
        {toast.description && (
          <div className="toast-description">{toast.description}</div>
        )}
        {toast.action && (
          <button
            onClick={() => {
              toast.action!.onClick();
              dismiss();
            }}
            style={{
              marginTop: "6px",
              fontSize: "var(--text-xs)",
              fontWeight: "var(--font-semibold)",
              color: accentColor,
              background: "none",
              border: "none",
              padding: 0,
              cursor: "pointer",
              display: "inline-block",
            }}
          >
            {toast.action.label}
          </button>
        )}
      </div>

      {/* Progress bar */}
      {duration > 0 && (
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: "2px",
            overflow: "hidden",
            borderRadius: "0 0 var(--radius-lg) var(--radius-lg)",
          }}
        >
          <div
            style={{
              height: "100%",
              background: accentColor,
              opacity: 0.5,
              width: "100%",
              transformOrigin: "left center",
              animation: `toast-progress ${duration}ms linear forwards`,
            }}
          />
        </div>
      )}

      {/* Dismiss button */}
      <button
        className="btn btn-ghost btn-icon btn-sm"
        onClick={dismiss}
        title="Dismiss"
        style={{
          flexShrink: 0,
          marginTop: "-2px",
          marginRight: "-4px",
          color: "var(--color-text-tertiary)",
        }}
      >
        <X size={13} />
      </button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Toast Container
// ---------------------------------------------------------------------------

export function ToastContainer() {
  const toasts = useWorkspaceStore((s) => s.toasts);

  if (toasts.length === 0) return null;

  return (
    <>
      {/* Keyframe injection — only once */}
      <style>{`
        @keyframes toast-progress {
          from { transform: scaleX(1); }
          to   { transform: scaleX(0); }
        }
      `}</style>

      <div className="toast-container" role="region" aria-label="Notifications" aria-live="polite">
        {toasts.map((toast) => (
          <Toast key={toast.id} toast={toast} />
        ))}
      </div>
    </>
  );
}
