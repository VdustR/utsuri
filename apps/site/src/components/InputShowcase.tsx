import React, { useState } from "react";
import { SearchInput, countGraphemes, Swap, Button, Fieldset, Icon, Input, Select, Switch } from "utsuri";

const bioError = "Keep theme descriptions to 80 characters or fewer for compact cards.";

export function InputShowcase() {
  const [search, setSearch] = useState("everforest");
  const [token, setToken] = useState("km_live_9f8a2c4b");
  const [showSecret, setShowSecret] = useState(false);
  const [bio, setBio] = useState("Quiet optical frames powered by OKLCH tokens.");
  const [locked, setLocked] = useState(false);
  const [scope, setScope] = useState("all");

  const length = countGraphemes(bio);
  const bioTooLong = length > 80;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1: Minimal Input & Textarea */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 420 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Standard Input (<code>--ut-control-h: 36px</code>) &amp; Textarea
          </h3>
        </div>
        <div className="ut-field">
          <label className="ut-field-label" htmlFor="in-basic">
            Workspace Name
          </label>
          <Input id="in-basic" defaultValue="Utsuri Studio" />
          <span className="ut-field-hint">
            Uses 16px floor on coarse touch pointers to prevent iOS Safari zoom.
          </span>
        </div>
      </section>

      {/* Tier 2: Adornments (Prefix Icon, Clear Button, Password Reveal) */}
      <section style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 420 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 2 · Input Group Adornments
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Prefix Icon + Clearable Search &amp; Secret Reveal (<code>.ut-input-group</code>)
          </h3>
        </div>

        <div className="ut-field">
          <label className="ut-field-label" htmlFor="in-search">
            Searchable Input with Clear
          </label>
          <div className="ut-input-group">
            <span className="ut-input-adornment" aria-hidden="true">
              <Icon name="magnifying-glass" size="sm" />
            </span>
            <SearchInput
              id="in-search"
              type="text"
              value={search}
              placeholder="Search tokens..."
              onValueChange={setSearch}
            />
            <button
              type="button"
              className="ut-icon-btn"
              data-variant="ghost"
              style={{ width: 30, height: 30, minHeight: "var(--ut-touch-target, 30px)", border: 0 }}
              aria-label="Clear search"
              disabled={!search}
              onClick={(event) => {
                event.currentTarget.parentElement?.querySelector("input")?.focus();
                setSearch("");
              }}
            >
              <Icon name="x" size="sm" />
            </button>
          </div>
        </div>

        <div className="ut-field">
          <label className="ut-field-label" htmlFor="in-secret">
            API Token (Masked)
          </label>
          <div className="ut-input-group">
            <input
              id="in-secret"
              type={showSecret ? "text" : "password"}
              className="ut-mono"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            <button
              type="button"
              className="ut-btn"
              data-variant="ghost"
              style={{ minHeight: "var(--ut-touch-target, 28px)", padding: "0 10px", fontSize: "0.78rem" }}
              onClick={() => setShowSecret((s) => !s)}
            >
              <Swap stateKey={showSecret} labels={{ true: "Hide", false: "Reveal" }} />
            </button>
          </div>
        </div>
      </section>

      {/* Tier 3: Character Counter, Error State & Disabled Cascade */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 420 }}>
        <div className="site-row" style={{ justifyContent: "space-between" }}>
          <div>
            <span className="ut-badge" data-tone="accent">
              Tier 3 · Validation &amp; Disabled Context
            </span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Live Character Counter + <code>aria-invalid</code> + <code>Fieldset</code>
            </h3>
          </div>
          <label className="site-row" style={{ gap: 6, fontSize: "0.84rem" }}>
            <Switch aria-label="Lock textarea" checked={locked} onCheckedChange={setLocked} />
            <span>Lock</span>
          </label>
        </div>

        <Fieldset disabled={locked}>
          <div className="ut-field">
            <div className="site-row" style={{ justifyContent: "space-between" }}>
              <label className="ut-field-label" htmlFor="in-bio">
                Theme Description
              </label>
              <span
                className="ut-mono"
                style={{
                  fontSize: "0.74rem",
                  color: bioTooLong ? "var(--ut-danger)" : "var(--ut-text-subtle)",
                }}
              >
                {length} / 80
              </span>
            </div>
            <textarea
              id="in-bio"
              className="ut-textarea"
              disabled={locked}
              aria-describedby={bioTooLong ? "in-bio-error" : undefined}
              aria-invalid={bioTooLong || undefined}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
            <Swap className="ut-field-error" reserve={[bioError]}>
              {bioTooLong && (
                <span role="alert" id="in-bio-error">
                  {bioError}
                </span>
              )}
            </Swap>
          </div>
        </Fieldset>
      </section>

      {/* Tier 4: Search Bar + Select + Primary CTA Toolbar Composition */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 4 · Toolbar Composition
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Search Input + Scoped Select + Submit Button (Unified <code>36px</code> Baseline)
          </h3>
        </div>
        <div className="ut-toolbar">
          <div className="ut-toolbar-group">
            <div className="ut-input-group" style={{ flex: "1 1 220px", maxWidth: 300 }}>
              <span className="ut-input-adornment" aria-hidden="true">
                <Icon name="magnifying-glass" size="sm" />
              </span>
              <input type="search" placeholder="Query documentation..." aria-label="Query documentation" />
            </div>
            <div style={{ width: 165 }}>
              <Select
                label="Search scope"
                hideLabel
                value={scope}
                onValueChange={setScope}
                options={[
                  { value: "all", label: "Scope: All" },
                  { value: "tokens", label: "Scope: Tokens" },
                  { value: "components", label: "Scope: Components" },
                ]}
              />
            </div>
            <Button variant="primary">Search</Button>
          </div>
        </div>
      </section>
    </div>
  );
}
