import React, { useMemo, useState } from "react";
import {
  SearchInput,
  ICON_NAMES,
  CopyButton,
  type IconWeight,
  Button,
  Icon,
  SegmentedControl,
  Toggle,
} from "utsuri";

export function IconShowcase() {
  // Tier 1 & 2: Weight + Size
  const [iconWeight, setIconWeight] = useState<IconWeight>("regular");
  const [query, setQuery] = useState("");
  const [selectedName, setSelectedName] = useState<(typeof ICON_NAMES)[number]>("sparkle");

  const snippet = `<Icon name="${selectedName}" weight="${iconWeight}" />`;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? ICON_NAMES.filter((n) => n.includes(q)) : ICON_NAMES;
  }, [query]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section style={{ display: "grid", gap: 10 }}>
        <h3 className="ut-display">When to fill an icon</h3>
        <p>
          Try pinning a message or turning notifications off. A filled icon marks a choice that stays active
          after you move away.
        </p>
        <div className="site-row">
          <Toggle>
            <Icon name="push-pin" /> Pin
          </Toggle>
          <Toggle defaultPressed>
            <Icon name="bell" /> Notifications
          </Toggle>
        </div>
        <p className="ut-muted">
          Changing the weight keeps the symbol sharp. Disclosure arrows rotate in place. A new symbol, such as
          the check after a successful copy, can briefly soften as it appears.
        </p>
      </section>

      {/* Tier 1: Weight & Size Scale */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Size &amp; Weight Matrix
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            First-Party <code>utsuri</code> (Phosphor Core MIT)
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Generated directly from official <code>@phosphor-icons/core</code> SVG assets across{" "}
            <code>regular</code>, <code>bold</code>, <code>fill</code>, and <code>duotone</code> weights with
            zero third-party React wrapper bloat.
          </p>
        </div>

        <div className="site-row" style={{ gap: 20, alignItems: "center" }}>
          {(["sm", "md", "lg"] as const).map((sz) => (
            <div key={sz} className="site-row" style={{ gap: 8 }}>
              <Icon name={selectedName} size={sz} weight={iconWeight} />
              <span className="ut-mono ut-muted" style={{ fontSize: "0.78rem" }}>
                {sz}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Tier 2 & 3: Searchable Explorer + Click-to-Copy */}
      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <span className="ut-badge">Tier 2 &amp; 3 · Interactive Explorer</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Filter {ICON_NAMES.length} Built-In Icons &amp; Switch Weight
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Click any icon tile to inspect its React usage below.
          </p>
        </div>

        <div className="ut-toolbar" style={{ alignItems: "center" }}>
          <div style={{ width: "min(100%, 360px)" }}>
            <SegmentedControl<IconWeight>
              aria-label="Phosphor icon weight"
              value={iconWeight}
              onValueChange={setIconWeight}
              options={[
                { value: "regular", label: "Regular" },
                { value: "bold", label: "Bold" },
                { value: "fill", label: "Fill" },
                { value: "duotone", label: "Duotone" },
              ]}
            />
          </div>
          <div className="ut-input-group" style={{ minWidth: 200, flex: 1 }}>
            <span className="ut-input-adornment" aria-hidden="true">
              <Icon name="magnifying-glass" size="sm" />
            </span>
            <SearchInput
              type="text"
              value={query}
              onValueChange={setQuery}
              placeholder="Filter icons (e.g. caret, check, moon)..."
              aria-label="Filter icons"
            />
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(112px, 1fr))",
            gap: 8,
          }}
        >
          {filtered.map((name) => {
            const active = name === selectedName;
            return (
              <Button
                aria-pressed={active}
                key={name}
                type="button"
                onClick={() => setSelectedName(name)}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 6,
                  padding: "10px 8px",
                }}
              >
                <Icon name={name} size="lg" weight={iconWeight} />
                <span className="ut-mono ut-muted" style={{ fontSize: "0.68rem", textAlign: "center" }}>
                  {name}
                </span>
              </Button>
            );
          })}
        </div>
      </section>

      {/* Tier 4: Composition Snippet */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 4 · Multi-Target Usage
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Selected Icon Across React &amp; Buttons
          </h3>
        </div>

        <div className="site-row" style={{ alignItems: "center" }}>
          <Button variant="primary">
            <Icon name={selectedName} size="sm" weight={iconWeight} />
            Action with {selectedName}
          </Button>
          <code className="ut-mono ut-muted" style={{ fontSize: "0.8rem" }}>
            {snippet}
          </code>
          <CopyButton label="Copy icon" value={snippet} />
        </div>
      </section>
    </div>
  );
}
