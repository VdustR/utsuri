import { useState } from "react";
import { Button, Card, SegmentedControl, Swap, Switch } from "utsuri";

const speeds = [
  { label: "1×", value: "normal" },
  { label: "¼×", value: "slow" },
];
const samples = [
  38, 35, 37, 34, 33, 25, 28, 24, 21, 26, 20, 19, 24, 21, 17, 15, 20, 14, 16, 13, 15, 12, 14, 18,
];
const path = samples.map((ms, i) => `${i === 0 ? "M" : "L"}${i * 12} ${76 - ms * 1.5}`).join(" ");

function Signal({ live, started }: { live: boolean; started: boolean }) {
  return (
    <div className="md-signal">
      <div className="md-line">
        <span className="ut-muted">Kyoto · 24 samples</span>
        <span className="ut-mono">18 ms</span>
      </div>
      <svg viewBox="-4 0 284 76" role="img" aria-label="Sample latency falls from 38 to 18 milliseconds">
        <path d="M0 18H276 M0 42H276 M0 66H276" stroke="var(--ut-border)" fill="none" />
        <path d={path} fill="none" stroke="var(--ut-link)" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="276" cy="49" r="3" fill="var(--ut-link)" />
      </svg>
      <div className="md-dock" data-started={started ? "" : undefined}>
        <span className="ut-muted" aria-hidden={live}>
          Alert paused
        </span>
        <div
          className="md-detail ut-popover-content"
          data-state={live ? "open" : "closed"}
          aria-hidden={!live}
        >
          <span>Alert above</span>
          <strong className="ut-mono">50 ms</strong>
        </div>
      </div>
    </div>
  );
}

export function MotionDirection() {
  const [live, setLive] = useState(false);
  const [speed, setSpeed] = useState("normal");
  const [started, setStarted] = useState(false);
  const change = (value: boolean) => {
    setStarted(true);
    setLive(value);
  };
  return (
    <div className="motion-direction" data-speed={speed}>
      <header>
        <h1 className="ut-display">Motion direction</h1>
        <p>
          Turn on either monitor to run both. Reverse midway and follow the switch, the status and the alert.
        </p>
      </header>
      <div className="md-tools">
        <Button variant="primary" onClick={() => change(!live)}>
          Toggle both
        </Button>
        <SegmentedControl
          aria-label="Playback speed"
          value={speed}
          onValueChange={setSpeed}
          options={speeds}
        />
        <span className="md-reduced">Reduced motion is on. Changes are immediate.</span>
      </div>
      <div className="md-pair">
        {["Stable label", "Changing label"].map((title, index) => (
          <section key={title} aria-label={title}>
            <h2 className="ut-display">{title}</h2>
            <Card>
              <div className="md-line">
                <strong>Monitoring</strong>
                <span className="md-state">
                  <Swap
                    stateKey={live}
                    labels={
                      index === 0 ? { true: "Kyoto", false: "Kyoto" } : { true: "Live", false: "Paused" }
                    }
                  />
                  <Switch aria-label={title} checked={live} onCheckedChange={change} />
                </span>
              </div>
              <Signal live={live} started={started} />
            </Card>
          </section>
        ))}
      </div>
    </div>
  );
}
