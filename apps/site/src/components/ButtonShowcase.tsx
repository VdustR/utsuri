import React, { useState } from "react";
import {
  useActionFeedback,
  CopyButton,
  Button,
  ButtonGroup,
  AlertDialog,
  DropdownMenu,
  Fieldset,
  Icon,
  SizeMorph,
  Swap,
  Switch,
} from "utsuri";

export function ButtonShowcase() {
  const actions = useActionFeedback();
  const formats = useActionFeedback();
  const [status, setStatus] = useState("Click any button to observe Studio Specular optics");

  // Tier 2: Icon swap, Ghost-Grid width lock & isolated SizeMorph pill
  const preset = useActionFeedback();
  const saving = preset.wait === "waiting" || preset.wait === "slow";
  const visualPhase = preset.wait === "quiet" ? "idle" : preset.phase;
  const [pillStage, setPillStage] = useState<0 | 1 | 2>(0);
  const pillStates = [
    { key: "idle", icon: "sparkle" as const, label: "Sync" },
    { key: "syncing", icon: "gear-six" as const, label: "Syncing Edge Nodes..." },
    { key: "done", icon: "check" as const, label: "Synced ✓" },
  ] as const;
  const activePill = pillStates[pillStage];

  // Tier 3: Joined ButtonGroup active mode
  const [viewMode, setViewMode] = useState<"system" | "dark" | "light">("system");

  // Tier 4: Fieldset cascade + destructive dialog
  const [locked, setLocked] = useState(false);

  const saveLabels = { idle: "Save Preset", pending: "Saving…", success: "Saved", error: "Save failed" };
  const handleSave = () =>
    void preset.run(() => new Promise((resolve) => window.setTimeout(resolve, 650)), saveLabels);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1: Variants & Global State Contract */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal &amp; Variants
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Semantic Variants &amp; Global State Contract
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Unified <code>--ut-control-h</code> (36px) height, fast enter (<code>110ms</code>) / soft leave (
            <code>240ms</code>) asymmetric decay, press scale, and <code>:disabled</code> guard.
          </p>
        </div>

        <div className="site-row">
          <Button variant="primary" onClick={() => setStatus("Clicked Primary")}>
            Primary
          </Button>
          <Button onClick={() => setStatus("Clicked Default")}>Default</Button>
          <Button variant="ghost" onClick={() => setStatus("Clicked Ghost")}>
            Ghost
          </Button>
          <Button variant="warning" onClick={() => setStatus("Clicked Warning")}>
            Warning
          </Button>
          <Button variant="danger" onClick={() => setStatus("Clicked Danger")}>
            Danger
          </Button>
          <Button disabled>Disabled</Button>
        </div>
        <output className="ut-muted">
          <Swap reserve={["Click any button to observe Studio Specular optics"]}>{status}</Swap>
        </output>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge">Tier 2 · Micro-Interactions</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Label transitions and stable sizing
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            <code>Swap</code> brings the new label into focus without leaving the old one underneath. Pass a{" "}
            <code>labels</code> map to reserve space for every state. Use <code>SizeMorph</code> for isolated
            controls.
          </p>
        </div>

        <div className="site-row" style={{ alignItems: "center", gap: 10 }}>
          <CopyButton variant="default" label="Copy Token" value="var(--ut-link)" />

          <Button
            variant="primary"
            pending={preset.pending}
            onClick={handleSave}
            aria-label={saveLabels.idle}
          >
            <Icon
              name={saving ? "sparkle" : preset.phase === "success" ? "check" : "download-simple"}
              size="sm"
            />
            <Swap stateKey={visualPhase} labels={saveLabels} />
          </Button>

          <span className="ut-sr-only" role="status">
            {preset.message}
          </span>
          <span style={{ marginLeft: "auto" }}>
            <Button
              variant="ghost"
              onClick={() => {
                const next = ((pillStage + 1) % 3) as 0 | 1 | 2;
                setPillStage(next);
              }}
            >
              <SizeMorph>
                <Swap stateKey={activePill.key}>
                  <Icon name={activePill.icon} size="sm" />
                  <span>{activePill.label}</span>
                </Swap>
              </SizeMorph>
            </Button>
          </span>
        </div>
      </section>

      {/* Tier 3: Joined ButtonGroup & Split Action */}
      <section id="button-group" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge">Tier 3 · Joined Optical Surface</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            <code>ButtonGroup</code> &amp; Split Dropdown Action
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Switch modes to move the selection. The selected icon fills in while each symbol stays sharp.
          </p>
        </div>

        <div className="site-row" style={{ gap: 14, alignItems: "center" }}>
          <ButtonGroup aria-label="Polarity mode group">
            {(
              [
                ["system", "System mode", "monitor"],
                ["dark", "Dark mode", "moon"],
                ["light", "Light mode", "sun"],
              ] as const
            ).map(([mode, label, icon]) => {
              const selected = viewMode === mode;
              return (
                <Button
                  key={mode}
                  className="ut-icon-btn"
                  aria-label={label}
                  aria-pressed={selected}
                  onClick={() => setViewMode(mode)}
                >
                  <Icon name={icon} />
                </Button>
              );
            })}
          </ButtonGroup>

          <ButtonGroup aria-label="Split export button">
            <Button onClick={() => formats.report("Demo preset exported.")}>
              <Icon name="download-simple" size="sm" /> Export
            </Button>
            <DropdownMenu
              trigger={<Icon name="caret-down" size="sm" />}
              triggerClassName="ut-icon-btn"
              triggerAriaLabel="More export formats"
              items={[
                {
                  id: "iterm",
                  label: "Export .itermcolors",
                  icon: <Icon name="swatches" size="sm" />,
                  onSelect: () => formats.report("Demo preset exported."),
                },
                {
                  id: "css",
                  label: "Copy CSS Variables",
                  icon: <Icon name="copy" size="sm" />,
                  onSelect: () =>
                    void formats.copy(
                      "--ut-link: " +
                        getComputedStyle(document.documentElement).getPropertyValue("--ut-link"),
                    ),
                },
                {
                  id: "reset",
                  label: "Reset Swatches",
                  icon: <Icon name="arrow-counter-clockwise" size="sm" />,
                  tone: "danger",
                  separatorBefore: true,
                  onSelect: () => formats.report("Swatches reset."),
                },
              ]}
            />
          </ButtonGroup>

          {formats.feedback}
        </div>
      </section>

      <section id="availability" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <span className="ut-badge" data-tone="accent">
              Tier 4 · Composition
            </span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Cascading <code>Fieldset</code> Lock + Local Escape Hatch
            </h3>
            <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
              Locking the action bar disables all inherited actions while keeping the explicit{" "}
              <code>disabled=&#123;false&#125;</code> Unlock button clickable.
            </p>
          </div>
          <label className="site-row" style={{ gap: 8, fontSize: "0.84rem" }}>
            <Switch checked={locked} onCheckedChange={setLocked} aria-label="Lock action bar" />
            <span>Lock Bar</span>
          </label>
        </div>

        <Fieldset disabled={locked}>
          <div className="site-row">
            <Button variant="primary" onClick={() => actions.report("Release bundle published.")}>
              Publish Release
            </Button>
            <Button variant="warning" onClick={() => actions.report("Release paused.")}>
              Pause Release
            </Button>
            <Button onClick={() => actions.report("Draft saved locally.")}>Save Draft</Button>
            <AlertDialog
              trigger="Delete Workspace"
              triggerVariant="danger"
              title="Delete workspace?"
              description="This permanently removes the workspace and all its drafts."
              cancelLabel="Cancel"
              confirmLabel="Delete"
              confirmVariant="danger"
              onConfirm={() => actions.report("Workspace deleted.")}
            />
            <Button variant="ghost" disabled={!locked} onClick={() => setLocked(false)}>
              Unlock Bar (Override)
            </Button>
          </div>
          <label className="site-row" style={{ gap: 8, marginTop: 12 }}>
            <Switch defaultChecked aria-label="Notify team" />
            Notify team
          </label>
        </Fieldset>
        {actions.feedback}
      </section>
    </div>
  );
}
