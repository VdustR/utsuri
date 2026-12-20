import React, { useMemo, useState } from "react";
import { Timeline, TimelineItem, Button, Input, SegmentedControl } from "utsuri";

interface TimelineEntry {
  id: number;
  title: string;
  detail: string;
  category: "tokens" | "optics" | "release";
  time: string;
}

const INITIAL_EVENTS: TimelineEntry[] = [
  {
    id: 1,
    title: "OKLCH Contrast Solver",
    detail: "Verified WCAG >= 4.5:1 across all 16 .itermcolors presets.",
    category: "tokens",
    time: "14:02",
  },
  {
    id: 2,
    title: "Safe Triangle Corridor",
    detail: "Shipped geometric submenu corridor with 0-FPS idle sleep.",
    category: "optics",
    time: "15:18",
  },
  {
    id: 3,
    title: "Portal Dialog Stacking",
    detail: "Eliminated z-index wars via isolated stacking contexts and portals.",
    category: "release",
    time: "16:40",
  },
  {
    id: 4,
    title: "38 Static Routes Built",
    detail: "Zero runtime errors confirmed in real Chrome verification.",
    category: "release",
    time: "17:05",
  },
];

export function TimelineShowcase() {
  const [filter, setFilter] = useState<"all" | "tokens" | "optics" | "release">("all");
  const [events, setEvents] = useState<TimelineEntry[]>(INITIAL_EVENTS);
  const [note, setNote] = useState("");

  const visibleEvents = useMemo(
    () => (filter === "all" ? events : events.filter((e) => e.category === filter)),
    [events, filter],
  );

  const appendEvent = () => {
    const trimmed = note.trim();
    if (!trimmed) return;
    setEvents((prev) => [
      {
        id: Date.now(),
        title: trimmed,
        detail: "Logged live from Timeline interactive composer.",
        category: "release",
        time: "Just now",
      },
      ...prev,
    ]);
    if (filter !== "all") setFilter("release");
    setNote("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Semantic Vertical Timeline
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            <code>Timeline</code> with vertical rail and aligned markers.
          </p>
        </div>

        <Timeline>
          <TimelineItem>
            <strong>Tokens</strong>
            <p className="ut-muted">.itermcolors → OKLCH 12-step neutral &amp; accent ramps</p>
          </TimelineItem>
          <TimelineItem>
            <strong>CSS @layer</strong>
            <p className="ut-muted">recipes, defensive layout, and scroll overflow fades</p>
          </TimelineItem>
          <TimelineItem>
            <strong>Optics &amp; FLIP</strong>
            <p className="ut-muted">Single WebGL2 canvas + composite FLIP glide engine</p>
          </TimelineItem>
        </Timeline>
      </section>

      {/* Tier 2, 3 & 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 560 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 2–4 · Filterable Live Activity Feed
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Category Filter + Live Event Logger
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Combines <code>SegmentedControl</code> filtering with an inline <code>Input</code> composer that
            appends events live.
          </p>
        </div>

        <div style={{ width: "min(100%, 340px)" }}>
          <SegmentedControl<"all" | "tokens" | "optics" | "release">
            aria-label="Filter timeline category"
            value={filter}
            onValueChange={setFilter}
            options={[
              { value: "all", label: "All" },
              { value: "tokens", label: "Tokens" },
              { value: "optics", label: "Optics" },
              { value: "release", label: "Release" },
            ]}
          />
        </div>

        <div className="ut-toolbar">
          <div style={{ flex: 1 }}>
            <Input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              onCommit={appendEvent}
              placeholder="Log a new release milestone..."
              aria-label="New timeline event"
            />
          </div>
          <Button variant="primary" onClick={appendEvent}>
            Log Event
          </Button>
          <span role="status" className="ut-sr-only">
            {events.length} events
          </span>
        </div>

        <Timeline>
          {visibleEvents.map((ev) => (
            <TimelineItem key={ev.id}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <strong>{ev.title}</strong>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span className="ut-tag">{ev.category}</span>
                  <span className="ut-mono ut-muted" style={{ fontSize: "0.74rem" }}>
                    {ev.time}
                  </span>
                </div>
              </div>
              <p className="ut-muted" style={{ fontSize: "0.84rem", marginTop: 2 }}>
                {ev.detail}
              </p>
            </TimelineItem>
          ))}
        </Timeline>
      </section>
    </div>
  );
}
