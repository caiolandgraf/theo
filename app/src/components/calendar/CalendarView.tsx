// =============================================================================
// Theo — Calendar View
// Monthly + weekly + agenda views integrated with pages (meeting/daily) and
// issues with dueDate. Clicking a day opens an anchored popup near the cell.
// =============================================================================

import {
    Calendar,
    ChevronLeft,
    ChevronRight,
    FileText,
    Hash,
    Plus,
} from "lucide-react";
import React, { useCallback, useMemo, useState } from "react";
import { createPage } from "@/lib/page-actions";
import { useWorkspaceStore } from "@/store/workspace.store";
import type { Issue, Page } from "@/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay(); // 0 = Sun
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, n: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatMonthYear(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

function formatWeekRange(start: Date): string {
  const end = addDays(start, 6);
  const opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" };
  return `${start.toLocaleDateString("en-US", opts)} – ${end.toLocaleDateString("en-US", { ...opts, year: "numeric" })}`;
}

function tsToDate(ts: number): Date {
  return new Date(ts);
}

function dateKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ViewMode = "month" | "week" | "agenda";

interface CalendarEvent {
  id: string;
  kind: "page" | "issue";
  title: string;
  emoji?: string;
  color: string;
  date: Date;
  page?: Page;
  issue?: Issue;
}

interface PopupAnchor {
  date: Date;
  /** viewport x/y of the triggering element's bounding rect */
  x: number;
  y: number;
  w: number;
  h: number;
}

// Priority colours for issues
const PRIORITY_COLOR: Record<string, string> = {
  urgent: "#F87171",
  high: "#FB923C",
  medium: "#FBBF24",
  low: "#6EE7B7",
  none: "var(--color-text-disabled)",
};

// ---------------------------------------------------------------------------
// Build events from store data
// ---------------------------------------------------------------------------

function useCalendarEvents(): Map<string, CalendarEvent[]> {
  const pages = useWorkspaceStore((s) => s.pages);
  const issues = useWorkspaceStore((s) => s.issues);

  return useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();

    const add = (key: string, ev: CalendarEvent) => {
      const arr = map.get(key) ?? [];
      arr.push(ev);
      map.set(key, arr);
    };

    for (const page of Object.values(pages)) {
      if (page.deletedAt) continue;

      let date: Date | null = null;

      const metaDate = (page.metadata as Record<string, unknown>).date;
      if (typeof metaDate === "string" || typeof metaDate === "number") {
        date = new Date(metaDate);
      } else if (page.type === "meeting" || page.type === "daily") {
        date = tsToDate(page.createdAt);
      }

      if (!date || Number.isNaN(date.getTime())) continue;

      add(dateKey(date), {
        id: page.id,
        kind: "page",
        title: page.title,
        emoji: page.emoji,
        color: page.type === "meeting" ? "#93C5FD" : "#C4B5FD",
        date,
        page,
      });
    }

    for (const issue of Object.values(issues)) {
      if (issue.deletedAt || !issue.dueDate) continue;
      const date = tsToDate(issue.dueDate);
      if (Number.isNaN(date.getTime())) continue;

      add(dateKey(date), {
        id: issue.id,
        kind: "issue",
        title: issue.title,
        color: PRIORITY_COLOR[issue.priority] ?? PRIORITY_COLOR.none,
        date,
        issue,
      });
    }

    return map;
  }, [pages, issues]);
}

// ---------------------------------------------------------------------------
// EventChip
// ---------------------------------------------------------------------------

function EventChip({ event }: { event: CalendarEvent }) {
  const openPanel = useWorkspaceStore((s) => s.openPanel);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (event.kind === "page" && event.page) {
        openPanel("page", event.page.id, event.page.title);
        useWorkspaceStore.getState().setActivePage(event.page.id);
      } else if (event.kind === "issue" && event.issue) {
        openPanel("issue", event.issue.id, event.issue.title);
      }
    },
    [event, openPanel],
  );

  return (
    <button
      type="button"
      onClick={handleClick}
      title={event.title}
      style={{
        width: "100%",
        height: "16px",
        borderRadius: "3px",
        background: `${event.color}22`,
        display: "flex",
        flexShrink: 0,
        cursor: "pointer",
        border: `1px solid ${event.color}55`,
        padding: "0 3px",
      }}
    >
      <span
        style={{
          display: "flex",
          alignItems: "center",
          gap: "3px",
          width: "100%",
          padding: "0",
          borderRadius: "2px",
          background: "transparent",
          border: "none",
          color: event.color,
          fontSize: "9px",
          fontFamily: "var(--font-sans)",
          fontWeight: 500,
          cursor: "pointer",
          textAlign: "left",
          overflow: "hidden",
          whiteSpace: "nowrap",
          textOverflow: "ellipsis",
          minWidth: 0,
        }}
      >
        {event.kind === "page" ? (
          event.emoji ? (
            <span style={{ fontSize: "9px", flexShrink: 0 }}>
              {event.emoji}
            </span>
          ) : (
            <FileText size={8} style={{ flexShrink: 0 }} />
          )
        ) : (
          <Hash size={8} style={{ flexShrink: 0 }} />
        )}
        <span
          style={{
            overflow: "hidden",
            textOverflow: "ellipsis",
            minWidth: 0,
          }}
        >
          {event.title}
        </span>
      </span>
    </button>
  );
}

// ---------------------------------------------------------------------------
// Month View
// ---------------------------------------------------------------------------

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function MonthView({
  cursor,
  events,
  onDayClick,
}: {
  cursor: Date;
  events: Map<string, CalendarEvent[]>;
  onDayClick: (date: Date, anchor: PopupAnchor) => void;
}) {
  const today = new Date();
  const monthStart = startOfMonth(cursor);
  const gridStart = startOfWeek(monthStart);

  const cells: Date[] = Array.from({ length: 42 }, (_, i) =>
    addDays(gridStart, i),
  );

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        overflow: "hidden",
      }}
    >
      {/* Weekday headers */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          borderBottom: "1px solid var(--color-border-subtle)",
        }}
      >
        {WEEKDAY_LABELS.map((d) => (
          <div
            key={d}
            style={{
              padding: "6px 8px",
              fontSize: "10px",
              fontWeight: 600,
              color: "var(--color-text-tertiary)",
              textTransform: "uppercase",
              letterSpacing: "0.05em",
              textAlign: "center",
            }}
          >
            {d}
          </div>
        ))}
      </div>

      {/* Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7, 1fr)",
          gridTemplateRows: "repeat(6, 1fr)",
          flex: 1,
          overflow: "hidden",
        }}
      >
        {cells.map((day, i) => {
          const isCurrentMonth = day.getMonth() === cursor.getMonth();
          const isToday = isSameDay(day, today);
          const key = dateKey(day);
          const dayEvents = events.get(key) ?? [];
          const MAX_CHIPS = 3;
          const overflow = dayEvents.length - MAX_CHIPS;

          return (
            <button
              type="button"
              key={dateKey(day)}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                onDayClick(day, {
                  date: day,
                  x: rect.left,
                  y: rect.top,
                  w: rect.width,
                  h: rect.height,
                });
              }}
              style={{
                borderRight:
                  i % 7 !== 6 ? "1px solid var(--color-border-subtle)" : "none",
                borderBottom:
                  i < 35 ? "1px solid var(--color-border-subtle)" : "none",
                borderTop: "none",
                borderLeft: "none",
                padding: "4px",
                display: "flex",
                flexDirection: "column",
                gap: "2px",
                cursor: "pointer",
                background: isToday ? "var(--color-accent)0A" : "transparent",
                transition: "background var(--duration-fast)",
                minHeight: 0,
                overflow: "hidden",
                textAlign: "left",
                fontFamily: "var(--font-sans)",
              }}
              onMouseEnter={(e) => {
                if (!isToday)
                  (e.currentTarget as HTMLButtonElement).style.background =
                    "var(--color-bg-secondary)";
              }}
              onMouseLeave={(e) => {
                if (!isToday)
                  (e.currentTarget as HTMLButtonElement).style.background =
                    "transparent";
              }}
            >
              {/* Day number */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "20px",
                  height: "20px",
                  borderRadius: "50%",
                  fontSize: "11px",
                  fontWeight: isToday ? 700 : 400,
                  color: isToday
                    ? "#fff"
                    : isCurrentMonth
                      ? "var(--color-text)"
                      : "var(--color-text-disabled)",
                  background: isToday ? "var(--color-accent)" : "transparent",
                  flexShrink: 0,
                }}
              >
                {day.getDate()}
              </div>

              {/* Event chips */}
              {dayEvents.slice(0, MAX_CHIPS).map((ev) => (
                <EventChip key={ev.id} event={ev} />
              ))}

              {overflow > 0 && (
                <div
                  style={{
                    fontSize: "9px",
                    color: "var(--color-text-tertiary)",
                    paddingLeft: "4px",
                  }}
                >
                  +{overflow} more
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Week View
// ---------------------------------------------------------------------------

const HOURS = Array.from({ length: 24 }, (_, i) => i);

function WeekView({
  cursor,
  events,
  onDayClick,
}: {
  cursor: Date;
  events: Map<string, CalendarEvent[]>;
  onDayClick: (date: Date, anchor: PopupAnchor) => void;
}) {
  const today = new Date();
  const weekStart = startOfWeek(cursor);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        overflow: "hidden",
      }}
    >
      {/* Day headers */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "48px repeat(7, 1fr)",
          borderBottom: "1px solid var(--color-border)",
          flexShrink: 0,
        }}
      >
        <div /> {/* time gutter spacer */}
        {days.map((day) => {
          const isToday = isSameDay(day, today);
          return (
            <button
              type="button"
              key={dateKey(day)}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                onDayClick(day, {
                  date: day,
                  x: rect.left,
                  y: rect.top,
                  w: rect.width,
                  h: rect.height,
                });
              }}
              style={{
                padding: "8px 4px",
                textAlign: "center",
                cursor: "pointer",
                borderLeft: "1px solid var(--color-border-subtle)",
                borderTop: "none",
                borderRight: "none",
                borderBottom: "none",
                background: isToday ? "var(--color-accent)0A" : "transparent",
                fontFamily: "var(--font-sans)",
              }}
            >
              <div
                style={{
                  fontSize: "9px",
                  fontWeight: 600,
                  color: "var(--color-text-tertiary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                {day.toLocaleDateString("en-US", { weekday: "short" })}
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "26px",
                  height: "26px",
                  borderRadius: "50%",
                  fontSize: "13px",
                  fontWeight: isToday ? 700 : 400,
                  color: isToday ? "#fff" : "var(--color-text)",
                  background: isToday ? "var(--color-accent)" : "transparent",
                  margin: "2px auto 0",
                }}
              >
                {day.getDate()}
              </div>
              {/* All-day events row */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                  marginTop: "4px",
                }}
              >
                {(events.get(dateKey(day)) ?? []).slice(0, 2).map((ev) => (
                  <EventChip key={ev.id} event={ev} />
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Hour grid */}
      <div style={{ flex: 1, overflowY: "auto" }}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "48px repeat(7, 1fr)",
            position: "relative",
          }}
        >
          {HOURS.map((h) => (
            <React.Fragment key={h}>
              {/* Time label */}
              <div
                style={{
                  height: "44px",
                  display: "flex",
                  alignItems: "flex-start",
                  justifyContent: "flex-end",
                  paddingRight: "8px",
                  paddingTop: "2px",
                  fontSize: "9px",
                  color: "var(--color-text-disabled)",
                  flexShrink: 0,
                  userSelect: "none",
                }}
              >
                {h === 0
                  ? "12 AM"
                  : h < 12
                    ? `${h} AM`
                    : h === 12
                      ? "12 PM"
                      : `${h - 12} PM`}
              </div>
              {/* Day columns */}
              {days.map((day) => (
                <div
                  key={dateKey(day)}
                  style={{
                    height: "44px",
                    borderLeft: "1px solid var(--color-border-subtle)",
                    borderTop:
                      h > 0 ? "1px solid var(--color-border-subtle)" : "none",
                  }}
                />
              ))}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Agenda View
// ---------------------------------------------------------------------------

function AgendaView({ events }: { events: Map<string, CalendarEvent[]> }) {
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const today = new Date();

  // Build next 60 days that have events
  const upcoming: Array<{ date: Date; evs: CalendarEvent[] }> = [];
  for (let i = 0; i < 60; i++) {
    const d = addDays(today, i);
    const evs = events.get(dateKey(d));
    if (evs && evs.length > 0) upcoming.push({ date: d, evs });
  }

  if (upcoming.length === 0) {
    return (
      <div
        style={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "8px",
          color: "var(--color-text-disabled)",
          fontSize: "13px",
          opacity: 0.6,
        }}
      >
        <Calendar size={32} />
        No upcoming events in the next 60 days
      </div>
    );
  }

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
      {upcoming.map(({ date, evs }) => {
        const isToday = isSameDay(date, today);

        return (
          <div
            key={dateKey(date)}
            style={{
              marginBottom: "20px",
              display: "flex",
              alignItems: "flex-start",
              gap: "14px",
            }}
          >
            {/* Date pill */}
            <div
              style={{
                paddingBottom: "8px",
                borderBottom: "1px solid var(--color-border-subtle)",
                fontSize: "11px",
                fontWeight: 600,
                color: isToday
                  ? "var(--color-accent)"
                  : "var(--color-text-secondary)",
              }}
            >
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: isToday
                    ? "var(--color-accent)"
                    : "var(--color-text-tertiary)",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                {date.toLocaleDateString("en-US", { weekday: "short" })}
              </div>
              <div
                style={{
                  fontSize: "20px",
                  fontWeight: 700,
                  color: isToday ? "var(--color-accent)" : "var(--color-text)",
                  lineHeight: 1.1,
                }}
              >
                {date.toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </div>
            </div>

            {/* Events list */}
            <div style={{ flex: 1 }}>
              {evs.map((ev) => (
                <button
                  type="button"
                  key={ev.id}
                  onClick={() => {
                    if (ev.kind === "page" && ev.page) {
                      openPanel("page", ev.page.id, ev.page.title);
                      useWorkspaceStore.getState().setActivePage(ev.page.id);
                    } else if (ev.kind === "issue" && ev.issue) {
                      openPanel("issue", ev.issue.id, ev.issue.title);
                    }
                  }}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    width: "100%",
                    padding: "8px 12px",
                    marginBottom: "6px",
                    background: "var(--color-bg-secondary)",
                    border: `1px solid var(--color-border-subtle)`,
                    borderLeft: `3px solid ${ev.color}`,
                    borderRadius: "var(--radius-md)",
                    cursor: "pointer",
                    textAlign: "left",
                    fontFamily: "var(--font-sans)",
                  }}
                >
                  <span style={{ fontSize: "14px", flexShrink: 0 }}>
                    {ev.kind === "page" ? (ev.emoji ?? "📄") : "🎯"}
                  </span>
                  <span
                    style={{
                      color: "var(--color-text-tertiary)",
                      flexShrink: 0,
                    }}
                  >
                    {ev.kind === "page" ? (
                      <FileText size={11} />
                    ) : (
                      <Hash size={11} />
                    )}
                  </span>
                  <span
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: "12px",
                      fontWeight: 500,
                      color: "var(--color-text)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {ev.title}
                  </span>
                  {ev.kind === "issue" && ev.issue && (
                    <span
                      style={{
                        fontSize: "10px",
                        color: ev.color,
                        marginTop: "2px",
                        fontWeight: 600,
                        background: `${ev.color}22`,
                        padding: "1px 5px",
                        borderRadius: "var(--radius-sm)",
                        flexShrink: 0,
                      }}
                    >
                      {ev.issue.priority}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// NewEventPopup — anchored near the clicked day cell
// ---------------------------------------------------------------------------

function NewEventPopup({
  anchor,
  onClose,
}: {
  anchor: PopupAnchor;
  onClose: () => void;
}) {
  const openPanel = useWorkspaceStore((s) => s.openPanel);
  const addToast = useWorkspaceStore((s) => s.addToast);

  const POPUP_W = 260;
  const POPUP_H = 220; // approx

  // Compute best position: prefer below-right of the cell,
  // then clamp to viewport so it never goes off-screen.
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let left = anchor.x + anchor.w / 2 - POPUP_W / 2;
  let top = anchor.y + anchor.h + 6;

  // Clamp horizontally
  left = Math.max(8, Math.min(left, vw - POPUP_W - 8));
  // If it would overflow the bottom, flip above
  if (top + POPUP_H > vh - 8) {
    top = anchor.y - POPUP_H - 6;
  }
  // Hard floor
  top = Math.max(8, top);

  const dateStr = anchor.date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const create = useCallback(
    async (type: "meeting" | "daily" | "note") => {
      const month = anchor.date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      const full = anchor.date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

      const titles: Record<string, string> = {
        meeting: `Meeting — ${month}`,
        daily: `Daily — ${full}`,
        note: `Note — ${month}`,
      };
      const emojis: Record<string, string> = {
        meeting: "📅",
        daily: "📋",
        note: "📄",
      };

      try {
        const page = await createPage({
          type,
          title: titles[type],
          emoji: emojis[type],
          metadata: { date: anchor.date.toISOString() },
        });
        openPanel("page", page.id, page.title);
        useWorkspaceStore.getState().setActivePage(page.id);
        onClose();
      } catch {
        addToast({ type: "error", title: "Failed to create page" });
      }
    },
    [anchor.date, openPanel, addToast, onClose],
  );

  return (
    <>
      {/* Invisible backdrop — click outside to close */}
      <button
        type="button"
        aria-label="Close"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 299,
          background: "transparent",
          border: "none",
          cursor: "default",
          padding: 0,
        }}
        onClick={onClose}
      />

      {/* Popup anchored to the clicked cell */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label="New calendar event"
        style={{
          position: "fixed",
          top: `${top}px`,
          left: `${left}px`,
          zIndex: 300,
          background: "var(--color-bg-elevated)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "0 12px 40px rgba(0,0,0,0.45)",
          padding: "16px",
          width: `${POPUP_W}px`,
          display: "flex",
          flexDirection: "column",
          gap: "10px",
        }}
      >
        {/* Header */}
        <div>
          <div
            style={{
              fontSize: "13px",
              fontWeight: 600,
              color: "var(--color-text)",
              marginBottom: "2px",
            }}
          >
            New event
          </div>
          <div
            style={{ fontSize: "11px", color: "var(--color-text-tertiary)" }}
          >
            {dateStr}
          </div>
        </div>

        {/* Options */}
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          {[
            { type: "meeting" as const, emoji: "📅", label: "Meeting note" },
            { type: "daily" as const, emoji: "📋", label: "Daily note" },
            { type: "note" as const, emoji: "📄", label: "Quick note" },
          ].map((opt) => (
            <button
              key={opt.type}
              type="button"
              onClick={() => create(opt.type)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "8px 12px",
                background: "var(--color-bg-secondary)",
                border: "1px solid var(--color-border-subtle)",
                borderRadius: "var(--radius-md)",
                cursor: "pointer",
                textAlign: "left",
                fontSize: "12px",
                color: "var(--color-text)",
                fontFamily: "var(--font-sans)",
                transition: "background var(--duration-fast)",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background =
                  "var(--color-bg-overlay)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.background =
                  "var(--color-bg-secondary)";
              }}
            >
              <span style={{ fontSize: "16px" }}>{opt.emoji}</span>
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          style={{
            padding: "4px",
            background: "none",
            border: "none",
            color: "var(--color-text-tertiary)",
            fontSize: "11px",
            cursor: "pointer",
            fontFamily: "var(--font-sans)",
          }}
        >
          Cancel
        </button>
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Main CalendarView export
// ---------------------------------------------------------------------------

export function CalendarView() {
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [cursor, setCursor] = useState(() => new Date());
  const [popupAnchor, setPopupAnchor] = useState<PopupAnchor | null>(null);
  const events = useCalendarEvents();

  const navigate = (direction: -1 | 1) => {
    setCursor((prev) => {
      const d = new Date(prev);
      if (viewMode === "month") {
        d.setMonth(d.getMonth() + direction);
      } else {
        d.setDate(d.getDate() + direction * 7);
      }
      return d;
    });
  };

  const goToday = () => setCursor(new Date());

  const handleDayClick = useCallback((date: Date, anchor: PopupAnchor) => {
    setPopupAnchor({ ...anchor, date });
  }, []);

  const heading =
    viewMode === "month"
      ? formatMonthYear(cursor)
      : viewMode === "week"
        ? formatWeekRange(startOfWeek(cursor))
        : "Upcoming";

  const totalEvents = useMemo(() => {
    let n = 0;
    events.forEach((arr) => {
      n += arr.length;
    });
    return n;
  }, [events]);

  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        height: "100%",
      }}
    >
      {/* ---- Toolbar ---- */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "10px 16px",
          borderBottom: "1px solid var(--color-border)",
          flexShrink: 0,
          userSelect: "none",
        }}
      >
        {/* Title */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            flex: 1,
          }}
        >
          <Calendar size={15} color="var(--color-accent)" />
          <span
            style={{
              fontSize: "14px",
              fontWeight: 600,
              color: "var(--color-text)",
            }}
          >
            {heading}
          </span>
          {totalEvents > 0 && (
            <span
              style={{
                fontSize: "10px",
                color: "var(--color-text-tertiary)",
                background: "var(--color-bg-overlay)",
                borderRadius: "var(--radius-full)",
                padding: "1px 6px",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {totalEvents}
            </span>
          )}
        </div>

        {/* Nav: prev / Today / next */}
        <div style={{ display: "flex", alignItems: "center", gap: "2px" }}>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => navigate(-1)}
            title="Previous"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={goToday}
            style={{ fontSize: "11px", padding: "3px 10px", minWidth: "52px" }}
          >
            Today
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={() => navigate(1)}
            title="Next"
          >
            <ChevronRight size={14} />
          </button>
        </div>

        {/* View mode switcher */}
        <div
          style={{
            display: "flex",
            background: "var(--color-bg-secondary)",
            borderRadius: "var(--radius-md)",
            padding: "2px",
            gap: "1px",
          }}
        >
          {(["month", "week", "agenda"] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setViewMode(mode)}
              style={{
                padding: "3px 10px",
                fontSize: "11px",
                fontFamily: "var(--font-sans)",
                fontWeight: 500,
                border: "none",
                borderRadius: "var(--radius-sm)",
                cursor: "pointer",
                background:
                  viewMode === mode
                    ? "var(--color-bg-elevated)"
                    : "transparent",
                color:
                  viewMode === mode
                    ? "var(--color-text)"
                    : "var(--color-text-tertiary)",
                transition: "background var(--duration-fast)",
                textTransform: "capitalize",
              }}
            >
              {mode}
            </button>
          ))}
        </div>

        {/* New event button */}
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setPopupAnchor({
              date: new Date(),
              x: rect.left,
              y: rect.bottom,
              w: rect.width,
              h: 0,
            });
          }}
          style={{
            gap: "4px",
            fontSize: "11px",
            display: "flex",
            alignItems: "center",
          }}
        >
          <Plus size={12} />
          New
        </button>
      </div>

      {/* ---- Main area ---- */}
      {viewMode === "month" && (
        <MonthView
          cursor={cursor}
          events={events}
          onDayClick={handleDayClick}
        />
      )}
      {viewMode === "week" && (
        <WeekView cursor={cursor} events={events} onDayClick={handleDayClick} />
      )}
      {viewMode === "agenda" && <AgendaView events={events} />}

      {/* ---- Anchored new-event popup ---- */}
      {popupAnchor && (
        <NewEventPopup
          anchor={popupAnchor}
          onClose={() => setPopupAnchor(null)}
        />
      )}
    </div>
  );
}
