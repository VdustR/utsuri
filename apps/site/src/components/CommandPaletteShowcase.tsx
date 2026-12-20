import React, { useEffect, useMemo, useState } from "react";
import { Swap, useActionFeedback, Button, CommandPalette, AlertDialog, Icon, Switch } from "utsuri";

export function CommandPaletteShowcase() {
  const basic = useActionFeedback();
  const launch = useActionFeedback();
  const [modKey, setModKey] = useState("⌘K");

  useEffect(() => {
    if (
      typeof navigator !== "undefined" &&
      !/mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent)
    ) {
      setModKey("Ctrl K");
    }
  }, []);

  // Tier 1
  const [basicOpen, setBasicOpen] = useState(false);

  // Tier 2 & 3 (Dynamic context actions + history log)
  const [ctxOpen, setCtxOpen] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const [history, setHistory] = useState<string[]>(["Ready — press ⌘K or click a trigger"]);

  // Tier 4 (Command Palette launching a Dialog)
  const [launchOpen, setLaunchOpen] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);

  const pushLog = (msg: string) => {
    setHistory((prev) => [msg, ...prev].slice(0, 4));
  };

  const contextActions = useMemo(() => {
    const base = [
      {
        value: "tokens",
        label: "Open Color & Tokens Reference",
        shortcut: "G T",
        onSelect: () => {
          pushLog("Navigated to Color & Tokens");
        },
      },
      {
        value: "export",
        label: "Export Current .itermcolors Preset",
        shortcut: "⌘ E",
        onSelect: () => {
          pushLog("Exported .itermcolors preset");
        },
      },
      {
        value: "toggle-admin",
        label: adminMode ? "Disable Admin Commands" : "Enable Admin Commands",
        shortcut: "⇧ A",
        onSelect: () => {
          setAdminMode((v) => !v);
          pushLog(adminMode ? "Disabled Admin Mode" : "Enabled Admin Mode");
        },
      },
    ];
    if (adminMode) {
      base.push(
        {
          value: "purge-cache",
          label: "[Admin] Purge Edge Token Cache",
          shortcut: "⌥ P",
          onSelect: () => {
            pushLog("[Admin] Purged edge cache");
          },
        },
        {
          value: "audit-log",
          label: "[Admin] Download Audit Log",
          shortcut: "⌥ L",
          onSelect: () => {
            pushLog("[Admin] Downloaded audit log");
          },
        },
      );
    }
    return base;
  }, [adminMode]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Global <code>⌘K</code> Command Palette
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Focus-trapped modal command runner with instant fuzzy filtering, keyboard shortcuts, and automatic
            focus return.
          </p>
        </div>

        <div className="site-row">
          <Button variant="primary" onClick={() => setBasicOpen(true)}>
            <Icon name="magnifying-glass" size="sm" />
            Open Command Palette
            <span className="ut-mono" style={{ opacity: 0.8, fontSize: "0.75rem", marginLeft: 4 }}>
              {modKey}
            </span>
          </Button>
        </div>

        {basic.feedback}
        <CommandPalette
          open={basicOpen}
          onOpenChange={setBasicOpen}
          bindShortcut
          actions={[
            {
              value: "foundations",
              label: "Go to Foundations",
              shortcut: "G F",
              onSelect: () => basic.report("Go to Foundations"),
            },
            {
              value: "optics",
              label: "Inspect Studio Specular Optics",
              shortcut: "G O",
              onSelect: () => basic.report("Inspect Studio Specular Optics"),
            },
            {
              value: "ping",
              label: "Run Sample Diagnostics",
              shortcut: "↵",
              onSelect: () => basic.report("Diagnostics passed (0ms drift)"),
            },
          ]}
        />
      </section>

      {/* Tier 2 & 3 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <span className="ut-badge">Tier 2 &amp; 3 · Context-Aware Actions</span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Dynamic Role Commands &amp; Execution Log
            </h3>
            <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
              Toggle <strong>Admin Mode</strong> to dynamically inject privileged commands into the palette.
            </p>
          </div>
          <label className="site-row" style={{ gap: 8, fontSize: "0.84rem" }}>
            <Switch checked={adminMode} onCheckedChange={setAdminMode} aria-label="Toggle Admin Mode" />
            <span>Admin Mode ({adminMode ? "5 cmds" : "3 cmds"})</span>
          </label>
        </div>

        <div className="site-row" style={{ alignItems: "center" }}>
          <Button onClick={() => setCtxOpen(true)}>
            <Swap
              stateKey={adminMode}
              labels={{ true: "Open Context Palette (Admin)", false: "Open Context Palette (Standard)" }}
            />
          </Button>
          <span className="ut-badge" data-tone={adminMode ? "accent" : undefined}>
            <Swap
              stateKey={adminMode}
              labels={{ true: "Admin commands active", false: "Standard commands" }}
            />
          </span>
        </div>

        <CommandPalette
          open={ctxOpen}
          onOpenChange={setCtxOpen}
          bindShortcut={false}
          placeholder={adminMode ? "Search standard & admin commands..." : "Search standard commands..."}
          actions={contextActions}
        />

        <div
          style={{
            padding: "10px 12px",
            borderRadius: "var(--ut-radius-sm)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-surface-sunken)",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <span className="ut-mono ut-muted" style={{ fontSize: "0.72rem" }}>
            RECENT EXECUTIONS
          </span>
          <span className="ut-sr-only" role="status">
            {history[0]}
          </span>
          {history.map((entry, idx) => (
            <div
              key={`${entry}-${idx}`}
              className="ut-mono"
              style={{ fontSize: "0.8rem", opacity: idx === 0 ? 1 : 0.65 }}
            >
              {idx === 0 ? "▸ " : "  "}
              {entry}
            </div>
          ))}
        </div>
      </section>

      {/* Tier 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 4 · Modal Handoff Composition
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Search Trigger Bar → Command Palette → Confirmation Dialog
          </h3>
          <p className="ut-muted" style={{ fontSize: "0.85rem" }}>
            Selecting a destructive command hands off cleanly from <code>CommandPalette</code> into a
            cancel-first <code>AlertDialog</code>.
          </p>
        </div>

        <div className="site-row">
          <button
            type="button"
            className="ut-btn"
            style={{ minWidth: 260, justifyContent: "space-between", color: "var(--ut-text-subtle)" }}
            onClick={() => setLaunchOpen(true)}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <Icon name="magnifying-glass" size="sm" />
              Quick jump or run action...
            </span>
            <span className="ut-badge" style={{ fontSize: "0.7rem" }}>
              {modKey}
            </span>
          </button>
        </div>

        <CommandPalette
          open={launchOpen}
          onOpenChange={setLaunchOpen}
          bindShortcut={false}
          actions={[
            {
              value: "reset-prefs",
              label: "Reset All Theme Preferences...",
              shortcut: "⌫",
              onSelect: () => {
                window.setTimeout(() => setResetDialogOpen(true), 40);
              },
            },
            {
              value: "notify",
              label: "Run Sample Command",
              shortcut: "T",
              onSelect: () => launch.report("Command executed."),
            },
          ]}
        />

        <AlertDialog
          open={resetDialogOpen}
          onOpenChange={setResetDialogOpen}
          motion="scale"
          title="Reset all preferences?"
          description="This replaces your custom preferences with the default settings."
          cancelLabel="Keep Settings"
          confirmLabel="Reset Now"
          confirmVariant="danger"
          onConfirm={() => {
            launch.report("Preferences reset.");
          }}
        />
        {launch.feedback}
      </section>
    </div>
  );
}
