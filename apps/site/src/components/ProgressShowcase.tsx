import React, { useState } from "react";
import { Swap, Button, Progress, Callout, Skeleton, Spinner, Switch } from "utsuri";

export function ProgressShowcase() {
  const [progress, setProgress] = useState(68);
  const [loading, setLoading] = useState(true);
  const [pipePct, setPipePct] = useState(0);
  const phase = pipePct === 0 ? "idle" : pipePct === 100 ? "complete" : "running";
  const running = phase === "running";

  React.useEffect(() => {
    if (!running) return;
    const timers = [
      window.setTimeout(() => setPipePct(52), 350),
      window.setTimeout(() => setPipePct(86), 750),
      window.setTimeout(() => setPipePct(100), 1150),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [running]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 440 }}>
        <div>
          <h3 className="ut-display site-example-title">Accessible Progress Meter</h3>
        </div>

        <Progress label="Package Build" value={progress} />
        <div className="site-row">
          <Button dir="ltr" onClick={() => setProgress((p) => Math.max(0, p - 20))}>
            -20%
          </Button>
          <Button dir="ltr" onClick={() => setProgress((p) => Math.min(100, p + 20))}>
            +20%
          </Button>
          <Button variant="ghost" onClick={() => setProgress(100)}>
            Complete
          </Button>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 440 }}>
        <div>
          <h3 className="ut-display site-example-title">
            Indeterminate Loading Indicator (<code>Spinner</code>)
          </h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Inherits <code>currentColor</code>, announces localized status, and degrades cleanly under{" "}
            <code>prefers-reduced-motion</code> and forced colors.
          </p>
        </div>

        <div className="site-row" style={{ gap: 16, alignItems: "center" }}>
          <Spinner size="sm" label="Checking tokens" />
          <Spinner label="Loading workspace" />
          <Spinner size="lg" label="Building release" />
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 520 }}>
        <div>
          <h3 className="ut-display site-example-title">
            Inline Status Callouts (<code>Callout</code>)
          </h3>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <Callout tone="accent">
            <strong>Info · OKLCH Tokens</strong>
            <span className="ut-muted">All 12-step neutral ramps adapt automatically to OS polarity.</span>
          </Callout>
          <Callout tone="success">
            <strong>Success · Zero-FOUC Verified</strong>
            <span className="ut-muted">Preferences hydrate synchronously before first paint.</span>
          </Callout>
          <Callout tone="danger">
            <strong>Danger · Breaking Change</strong>
            <span className="ut-muted">Removing a public CSS variable requires a major version bump.</span>
          </Callout>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 460 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <h3 className="ut-display site-example-title">
              Zero-Layout-Shift Loading Skeleton (<code>Skeleton</code>)
            </h3>
          </div>
          <label className="site-row" style={{ gap: 8, fontSize: "var(--ut-type-label)" }}>
            <Switch checked={loading} onCheckedChange={setLoading} aria-label="Toggle skeleton loading" />
            <span>Loading</span>
          </label>
        </div>

        <div
          style={{
            padding: 14,
            borderRadius: "var(--ut-radius-md)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-surface)",
            minHeight: 74,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <strong className="ut-display">
            <Skeleton loading={loading}>Rosé Pine Dawn</Skeleton>
          </strong>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            <Skeleton loading={loading}>
              Loaded 16 ANSI color slots and solved WCAG contrast pairs in 1.2ms.
            </Skeleton>
          </p>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 520 }}>
        <div>
          <h3 className="ut-display site-example-title">Release Pipeline Simulation</h3>
        </div>

        <div
          style={{
            padding: 16,
            borderRadius: "var(--ut-radius-md)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-surface)",
            display: "flex",
            flexDirection: "column",
            gap: 12,
          }}
        >
          <Progress label="Release Pipeline" value={pipePct} />
          <Callout tone={phase === "complete" ? "success" : "accent"}>
            <strong role="status">
              <Swap
                stateKey={phase}
                labels={{
                  idle: "Ready to Run",
                  running: "Running Verification",
                  complete: "All Checks Green",
                }}
              />
            </strong>
            <span className="ut-muted">
              <Swap
                stateKey={phase}
                labels={{
                  idle: "Simulate a build without publishing a release.",
                  running: "Checking types, bundles, and static routes…",
                  complete: "The simulated build passed all three checks.",
                }}
              />
            </span>
          </Callout>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button variant="primary" onClick={() => setPipePct(running ? 0 : 15)}>
              <Swap stateKey={running} labels={{ true: "Cancel run", false: "Run Release Pipeline" }} />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
