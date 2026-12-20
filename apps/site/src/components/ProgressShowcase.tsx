import React, { useState } from "react";
import { Swap, Button, Progress, Callout, Skeleton, Switch } from "utsuri";

export function ProgressShowcase() {
  // Tier 1
  const [progress, setProgress] = useState(68);

  // Tier 3: Skeleton loading toggle
  const [loading, setLoading] = useState(true);

  // Tier 4: Simulated multi-step pipeline
  const [pipePct, setPipePct] = useState(100);
  const [running, setRunning] = useState(false);

  const runPipeline = () => {
    if (running) return;
    setRunning(true);
    setPipePct(15);
  };

  React.useEffect(() => {
    if (!running) return;
    const timers = [
      window.setTimeout(() => setPipePct(52), 350),
      window.setTimeout(() => setPipePct(86), 750),
      window.setTimeout(() => {
        setPipePct(100);
        setRunning(false);
      }, 1150),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [running]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 440 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Determinate Progress
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Accessible Progress Meter
          </h3>
        </div>

        <Progress label="Package Build" value={progress} />
        <div className="site-row">
          <Button onClick={() => setProgress((p) => Math.max(0, p - 20))}>-20%</Button>
          <Button onClick={() => setProgress((p) => Math.min(100, p + 20))}>+20%</Button>
          <Button variant="ghost" onClick={() => setProgress(100)}>
            Complete
          </Button>
        </div>
      </section>

      {/* Tier 2 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 520 }}>
        <div>
          <span className="ut-badge">Tier 2 · Semantic Callouts</span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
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

      {/* Tier 3 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 460 }}>
        <div className="site-row" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
          <div>
            <span className="ut-badge">Tier 3 · Skeleton Placeholders</span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Zero-Layout-Shift Loading Skeleton (<code>Skeleton</code>)
            </h3>
          </div>
          <label className="site-row" style={{ gap: 8, fontSize: "0.84rem" }}>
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
          <p className="ut-muted" style={{ fontSize: "0.84rem" }}>
            <Skeleton loading={loading}>
              Loaded 16 ANSI color slots and solved WCAG contrast pairs in 1.2ms.
            </Skeleton>
          </p>
        </div>
      </section>

      {/* Tier 4 */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 520 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 4 · Build Pipeline Composition
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Progress Bar + Live Status Callout
          </h3>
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
          <Callout tone={running ? "accent" : "success"}>
            <strong role="status">
              <Swap stateKey={running} labels={{ true: "Running Verification", false: "All Checks Green" }} />
            </strong>
            <span className="ut-muted">
              <Swap
                stateKey={running}
                labels={{
                  true: "Compiling TypeScript, bundles, and Astro static routes...",
                  false: "0 TypeScript errors · All routes verified.",
                }}
              />
            </span>
          </Callout>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <Button variant="primary" pending={running} onClick={runPipeline}>
              <Swap stateKey={running} labels={{ true: "Running...", false: "Run Release Pipeline" }} />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
