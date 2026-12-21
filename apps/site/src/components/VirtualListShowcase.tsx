import React, { useMemo, useRef, useState } from "react";
import { isComposingKey, SearchInput, Button, Icon, VirtualList, type VirtualListHandle } from "utsuri";

const LOG_ITEMS = Array.from({ length: 10000 }, (_, i) => ({
  id: i + 1,
  code: `EVT-${String(i + 1).padStart(5, "0")}`,
  message:
    i % 3 === 0
      ? "Resolved OKLCH token ramp"
      : i % 3 === 1
        ? "Synced WebGL2 specular slot"
        : "Validated WCAG contrast >= 4.5:1",
  ms: (0.4 + ((i * 7) % 42) / 10).toFixed(1),
}));

const VARIABLE_ITEMS = Array.from({ length: 1200 }, (_, i) => {
  const bodies = [
    "Short one-line audit entry.",
    "Medium note: Verified sticky table column uses 100% opaque --ut-surface-hover so underlying cells never bleed through during horizontal scroll.",
    "Long multi-line entry: Utsuri combines Semantic HTML + CSS Primitives, a single 0-FPS idle WebGL2 Studio Specular engine, and TanStack headless engines (Table, Virtual, Form) so complex views stay fast without reinventing virtualization or table state.",
  ];
  return {
    id: i + 1,
    author: i % 2 === 0 ? "Design Systems" : "Motion Design",
    body: bodies[i % 3]!,
  };
});

const HORIZONTAL_CARDS = Array.from({ length: 2000 }, (_, i) => ({
  id: i + 1,
  title: `Preset #${String(i + 1).padStart(4, "0")}`,
  hue: (i * 29) % 360,
}));

const TEN_THOUSAND_OPTIONS = Array.from({ length: 10000 }, (_, i) => ({
  value: `opt-${String(i + 1).padStart(5, "0")}`,
  label: `Token Option #${String(i + 1).padStart(5, "0")}`,
  group: i % 4 === 0 ? "Neutral" : i % 4 === 1 ? "Accent" : i % 4 === 2 ? "Semantic" : "Status",
}));

export function VirtualListShowcase() {
  const tier1Ref = useRef<VirtualListHandle>(null);

  const pickerTrigger = useRef<HTMLButtonElement>(null);
  const closePicker = () => {
    setPickerOpen(false);
    pickerTrigger.current?.focus();
  };
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedOpt, setSelectedOpt] = useState(TEN_THOUSAND_OPTIONS[0]!);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TEN_THOUSAND_OPTIONS;
    return TEN_THOUSAND_OPTIONS.filter(
      (opt) => opt.label.toLowerCase().includes(q) || opt.group.toLowerCase().includes(q),
    );
  }, [query]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="site-row" style={{ justifyContent: "space-between" }}>
          <div>
            <h3 className="ut-display site-example-title">10,000-Row Log Stream + Imperative Scroll Jump</h3>
          </div>
          <div className="site-row" style={{ gap: 8 }}>
            <Button onClick={() => tier1Ref.current?.scrollToIndex(0, { align: "start" })}>Top</Button>
            <Button
              variant="primary"
              onClick={() => tier1Ref.current?.scrollToIndex(4999, { align: "start" })}
            >
              Jump to #5,000
            </Button>
          </div>
        </div>

        <div data-vlist-tier1="">
          <VirtualList
            listRef={tier1Ref}
            items={LOG_ITEMS}
            height={220}
            estimateSize={40}
            dynamicSize
            renderItem={(item) => (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  gap: "4px 12px",
                  width: "100%",
                  fontSize: "var(--ut-type-label)",
                }}
              >
                <code className="ut-mono ut-muted">{item.code}</code>
                <span style={{ flex: "1 1 12em", overflowWrap: "anywhere" }}>{item.message}</span>
                <span className="ut-mono ut-muted" style={{ flexShrink: 0 }}>
                  {item.ms} ms
                </span>
              </div>
            )}
          />
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">
            Variable-Height Feed (1,200 Multi-Line Items via <code>measureElement</code>)
          </h3>
        </div>

        <div data-vlist-tier2="">
          <VirtualList
            items={VARIABLE_ITEMS}
            height={240}
            estimateSize={72}
            dynamicSize
            renderItem={(item) => (
              <div style={{ display: "flex", flexDirection: "column", gap: 4, width: "100%" }}>
                <div className="site-row" style={{ justifyContent: "space-between" }}>
                  <strong style={{ fontSize: "var(--ut-type-label)" }}>{item.author}</strong>
                  <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                    #{item.id}
                  </span>
                </div>
                <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)", margin: 0 }}>
                  {item.body}
                </p>
              </div>
            )}
          />
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">
            2,000-Card Horizontal Strip with Scroll-Driven Fade
          </h3>
        </div>

        <div data-vlist-tier3="">
          <VirtualList
            items={HORIZONTAL_CARDS}
            orientation="horizontal"
            height={118}
            estimateSize={156}
            renderItem={(card) => (
              <div
                style={{
                  width: "100%",
                  borderRadius: "var(--ut-radius-sm)",
                  border: "1px solid var(--ut-border)",
                  background: "var(--ut-surface-raised)",
                  padding: "10px 12px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <span
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: "var(--ut-radius-xs)",
                    background: `oklch(0.65 0.14 ${card.hue})`,
                    border: "1px solid var(--ut-border-strong)",
                  }}
                />
                <div>
                  <div style={{ fontSize: "var(--ut-type-caption)", fontWeight: 600 }}>{card.title}</div>
                  <div className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                    H {card.hue}°
                  </div>
                </div>
              </div>
            )}
          />
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">
            Filter 10,000 options with <code>VirtualList</code>
          </h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)", marginTop: 4 }}>
            This custom picker combines a search field and a virtual list inside a popover. Use Combobox for a
            standard filterable list.
          </p>
        </div>

        <div
          style={{ position: "relative", maxWidth: 360 }}
          data-vlist-tier4=""
          onKeyDown={(event) => {
            if (
              pickerOpen &&
              event.key === "Escape" &&
              !isComposingKey(event.nativeEvent) &&
              !event.defaultPrevented
            ) {
              event.preventDefault();
              closePicker();
            }
          }}
        >
          <button
            type="button"
            className="ut-select-trigger"
            aria-expanded={pickerOpen}
            ref={pickerTrigger}
            onClick={() => setPickerOpen((o) => !o)}
          >
            <span>{selectedOpt.label}</span>
            <Icon name="caret-down" size="sm" />
          </button>

          {pickerOpen && (
            <div
              className="ut-card"
              style={{
                marginTop: 6,
                padding: 8,
                background: "var(--ut-surface-raised)",
                boxShadow: "var(--ut-shadow-md)",
                display: "flex",
                flexDirection: "column",
                gap: 8,
              }}
            >
              <SearchInput
                type="search"
                placeholder="Filter 10,000 options (e.g. 04200)..."
                aria-label="Filter 10,000 options"
                value={query}
                onValueChange={setQuery}
                autoFocus
              />
              {filteredOptions.length === 0 ? (
                <div
                  role="status"
                  className="ut-muted"
                  style={{ padding: 14, textAlign: "center", fontSize: "var(--ut-type-label)" }}
                >
                  No matching options
                </div>
              ) : (
                <VirtualList
                  header={
                    <span role="status" className="ut-mono ut-muted">
                      {filteredOptions.length.toLocaleString()} matching{" "}
                      {filteredOptions.length === 1 ? "option" : "options"}
                    </span>
                  }
                  items={filteredOptions}
                  getItemKey={(option) => option.value}
                  height={200}
                  estimateSize={36}
                  renderItem={(opt) => {
                    const isSelected = opt.value === selectedOpt.value;
                    return (
                      <button
                        type="button"
                        aria-current={isSelected ? "true" : undefined}
                        className="ut-menu-item"
                        style={{
                          width: "100%",
                          border: 0,
                          background: isSelected ? "var(--ut-accent-soft)" : undefined,
                          color: "var(--ut-text)",
                          font: "inherit",
                          fontSize: "var(--ut-type-label)",
                          padding: "4px 6px",
                        }}
                        onClick={() => {
                          setSelectedOpt(opt);
                          closePicker();
                        }}
                      >
                        <span>{opt.label}</span>
                        <span className="ut-badge">{opt.group}</span>
                      </button>
                    );
                  }}
                />
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
