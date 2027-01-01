import { copyMessages } from "./copyFeedback";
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
  IconButton,
  SizeMorph,
  Swap,
  Switch,
} from "utsuri";

const exported = "Demo preset exported.";
const reset = "Swatches reset.";

export function ButtonShowcase() {
  const actions = useActionFeedback();
  const formats = useActionFeedback([...copyMessages, exported, reset]);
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
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Button variants</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Try the buttons with a pointer or keyboard. The disabled button skips the tab order.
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
          <h3 className="ut-display site-example-title">
            <code>IconButton</code> variants, sizes &amp; tooltips
          </h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Icon-only actions require an accessible <code>aria-label</code> and optionally attach a{" "}
            <code>Tooltip</code> directly.
          </p>
        </div>

        <div className="site-row" style={{ alignItems: "center" }}>
          <IconButton
            icon="plus"
            variant="primary"
            size="sm"
            aria-label="Create preset"
            tooltip="Create preset"
            onClick={() => setStatus("Clicked Create IconButton")}
          />
          <IconButton
            icon="swatches"
            aria-label="Inspect swatches"
            tooltip="Inspect swatches"
            onClick={() => setStatus("Clicked Swatches IconButton")}
          />
          <IconButton
            icon="gear-six"
            variant="ghost"
            aria-label="Workspace settings"
            tooltip="Workspace settings"
            onClick={() => setStatus("Clicked Settings IconButton")}
          />
          <IconButton
            icon="trash"
            variant="danger"
            size="lg"
            aria-label="Delete draft"
            tooltip="Delete draft"
            onClick={() => setStatus("Clicked Delete IconButton")}
          />
          <IconButton
            icon="bell"
            disabled
            focusableWhenDisabled
            aria-label="Notifications muted"
            tooltip="Notifications are muted in this workspace"
          />
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Label transitions and stable sizing</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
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

      <section id="button-group" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">
            <code>ButtonGroup</code> &amp; Split Dropdown Action
          </h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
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
            <Button onClick={() => formats.report(exported)}>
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
                  onSelect: () => formats.report(exported),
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
                  onSelect: () => formats.report(reset),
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
            <h3 className="ut-display site-example-title">
              Cascading <code>Fieldset</code> Lock + Local Escape Hatch
            </h3>
            <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
              Locking the action bar disables all inherited actions while keeping the explicit{" "}
              <code>disabled=&#123;false&#125;</code> Unlock button clickable.
            </p>
          </div>
          <label className="site-row" style={{ gap: 8, fontSize: "var(--ut-type-label)" }}>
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
