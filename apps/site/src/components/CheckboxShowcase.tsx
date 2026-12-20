import React, { useState } from "react";
import { useActionFeedback, Button, Checkbox, Fieldset, Switch } from "utsuri";

const PERMISSIONS = [
  { id: "tokens:read", label: "Read OKLCH tokens & presets" },
  { id: "tokens:write", label: "Publish custom .itermcolors themes" },
  { id: "optics:tune", label: "Configure Studio Specular optics" },
  { id: "deploy:prod", label: "Trigger production static builds" },
] as const;

export function CheckboxShowcase() {
  const save = useActionFeedback();

  // Tier 1
  const [followOs, setFollowOs] = useState(true);

  // Tier 2: Group selection + Select All
  const [selected, setSelected] = useState<string[]>(["tokens:read", "optics:tune"]);
  const allSelected = selected.length === PERMISSIONS.length;
  const someSelected = selected.length > 0 && !allSelected;

  // Tier 3: Cascading Fieldset Lock
  const [locked, setLocked] = useState(false);

  const toggleItem = (id: string, checked: boolean) => {
    setSelected((prev) => (checked ? [...new Set([...prev, id])] : prev.filter((x) => x !== id)));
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
            Single Boolean Checkbox
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Crisp Phosphor check glyph, global hover/active/focus-visible timing, and accessible label
            wrapping.
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Checkbox
            checked={followOs}
            onCheckedChange={setFollowOs}
            label="Follow OS prefers-color-scheme automatically"
          />
          <Checkbox
            checked={true}
            onCheckedChange={() => {}}
            disabled
            label="Disabled checked (read-only invariant)"
          />
          <output className="ut-mono ut-muted" style={{ fontSize: "0.8rem" }}>
            followOs: {String(followOs)}
          </output>
        </div>
      </section>

      {/* Tier 2 & 3 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <span className="ut-badge">Tier 2 &amp; 3 · Group Select-All</span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Multi-Select Permission Matrix
            </h3>
            <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
              Master toggle coordinates partial vs. full selection state across child checkboxes.
            </p>
          </div>
          <span
            className="ut-badge"
            data-tone={allSelected ? "success" : someSelected ? "accent" : undefined}
          >
            {selected.length} / {PERMISSIONS.length} selected
          </span>
        </div>

        <div
          style={{
            padding: 14,
            borderRadius: "var(--ut-radius-md)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-surface)",
            display: "flex",
            flexDirection: "column",
            gap: 10,
            maxWidth: 440,
          }}
        >
          <Checkbox
            checked={allSelected}
            onCheckedChange={(checked) => setSelected(checked ? PERMISSIONS.map((p) => p.id) : [])}
            label="Select all permissions"
          />
          <hr style={{ border: 0, borderTop: "1px solid var(--ut-border)", margin: "2px 0" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 8, paddingLeft: 18 }}>
            {PERMISSIONS.map((perm) => (
              <Checkbox
                key={perm.id}
                checked={selected.includes(perm.id)}
                onCheckedChange={(checked) => toggleItem(perm.id, checked)}
                label={perm.label}
              />
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, paddingTop: 4 }}>
            <Button variant="ghost" onClick={() => setSelected([])}>
              Clear
            </Button>
            <Button
              variant="primary"
              onClick={() => save.report(`Updated permissions for ${selected.length} scopes.`)}
            >
              Save Scopes
            </Button>
          </div>
        </div>
        {save.feedback}
      </section>

      {/* Tier 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 440 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <span className="ut-badge" data-tone="accent">
              Tier 4 · Context Composition
            </span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Cascading <code>Fieldset</code> Lock
            </h3>
          </div>
          <label className="site-row" style={{ gap: 8, fontSize: "0.84rem" }}>
            <Switch checked={locked} onCheckedChange={setLocked} aria-label="Lock notification checkboxes" />
            <span>Lock Group</span>
          </label>
        </div>

        <Fieldset disabled={locked} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Checkbox defaultChecked label="Email digest for breaking token changes" />
          <Checkbox label="Slack webhook on release build" />
          <Checkbox
            disabled={false}
            checked={!locked}
            onCheckedChange={(v) => setLocked(!v)}
            label="Allow editing (local disabled={false} override)"
          />
        </Fieldset>
      </section>
    </div>
  );
}
