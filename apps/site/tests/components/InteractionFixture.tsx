import { useState } from "react";
import { Button, Card, Dialog, SegmentedControl, Swap, Switch, useSensoryFeedback } from "utsuri";

const regions = [
  { name: "Kyoto", latency: 18 },
  { name: "Taipei", latency: 32 },
  { name: "Singapore", latency: 54 },
];
const ranges = [
  { label: "Day", value: "Day" },
  { label: "Week", value: "Week" },
  { label: "Month", value: "Month" },
] as const;

function SensoryPreview() {
  const { sound, vibration, setSound, setVibration, support, play } = useSensoryFeedback();
  const [count, setCount] = useState(0);
  const preview = () => {
    setCount((n) => n + 1);
    void play();
  };
  return (
    <Card>
      <h2 className="ut-display">Optional feedback</h2>
      <p className="ut-muted">
        Try a soft tone or a short vibration. These settings apply only to this preview.
      </p>
      <div className="fixture-settings">
        <span>
          <Switch aria-label="Sound" checked={sound} disabled={!support.sound} onCheckedChange={setSound} />
          Sound{!support.sound && " unavailable"}
        </span>
        <span>
          <Switch
            aria-label="Vibration"
            checked={vibration}
            disabled={!support.vibration}
            onCheckedChange={setVibration}
          />
          Vibration{!support.vibration && " unavailable"}
        </span>
      </div>
      <div className="fixture-actions">
        <Button onClick={preview}>Preview</Button>
        <output>Previews · {count}</output>
      </div>
    </Card>
  );
}

function TargetPractice() {
  const [show, setShow] = useState(false);
  const [source, setSource] = useState("Ready");
  const [phase, setPhase] = useState("Waiting");
  const [counts, setCounts] = useState({ Left: 0, Right: 0 });
  return (
    <Card>
      <h2 id="precision" className="ut-display">
        Interaction precision
      </h2>
      <p className="ut-muted">Tap either side. Drag out with a mouse or scroll to cancel.</p>
      <div className="precision-pad" data-outline={show || undefined}>
        <label>
          <Switch aria-label="Show hit areas" checked={show} onCheckedChange={setShow} />
          Show hit areas
        </label>
        <div
          className="fixture-actions"
          role="group"
          aria-label="Target practice"
          onPointerDown={(event) => {
            if (!(event.target as Element).closest("button")) return;
            setSource(event.pointerType);
            setPhase("Pressed");
          }}
          onPointerCancel={() => setPhase("Canceled")}
          onPointerLeave={() => setPhase((value) => (value === "Pressed" ? "Outside" : value))}
          onPointerUp={() => setPhase("Released")}
          onBlur={() => setPhase((value) => (value === "Pressed" ? "Canceled" : value))}
        >
          {(["Left", "Right"] as const).map((side) => (
            <Button
              key={side}
              variant="ghost"
              aria-label={side}
              onClick={(event) => {
                if (event.detail === 0) setSource("Keyboard or assistive input");
                setPhase(side + " activated");
                setCounts((prev) => ({ ...prev, [side]: prev[side] + 1 }));
              }}
            >
              {side} <span className="ut-mono">{counts[side]}</span>
            </Button>
          ))}
        </div>
        <output>
          {source} · {phase}
        </output>
      </div>
    </Card>
  );
}

export function InteractionFixture() {
  const [range, setRange] = useState<"Day" | "Week" | "Month">("Day");
  const [descending, setDescending] = useState(false);
  const [open, setOpen] = useState(false);
  const rows = descending ? [...regions].reverse() : regions;
  return (
    <div className="interaction-fixture">
      <header>
        <h1 className="ut-display">Interaction</h1>
        <p className="ut-muted">
          Change direction before a movement finishes. Watch where the next movement starts.
        </p>
      </header>
      <Card>
        <h2 className="ut-display">Change the time range</h2>
        <p className="ut-muted">Use the arrow keys or switch rapidly between Day and Month.</p>
        <SegmentedControl aria-label="Time range" options={ranges} value={range} onValueChange={setRange} />
        <output>
          Showing latency by <Swap stateKey={range} labels={{ Day: "day", Week: "week", Month: "month" }} />
        </output>
      </Card>
      <TargetPractice />
      <Card>
        <h2 className="ut-display">Reverse the list</h2>
        <p className="ut-muted">Press twice in quick succession. Follow Kyoto as it changes direction.</p>
        <ol data-utsuri-flip="" aria-label="Latency by region">
          {rows.map((row) => (
            <li key={row.name}>
              <span>{row.name}</span>
              <span className="ut-mono">{row.latency} ms</span>
            </li>
          ))}
        </ol>
        <div className="fixture-actions">
          <Button variant="primary" onClick={() => setDescending((v) => !v)}>
            Reverse order
          </Button>
          <Dialog
            trigger="View details"
            open={open}
            onOpenChange={setOpen}
            title="Regional latency"
            description="Lower values indicate a faster response."
            confirmLabel="Reverse order"
            onConfirm={() => setDescending((v) => !v)}
          >
            <p>Kyoto has the shortest response time at 18 ms. Press Escape to return to the list.</p>
          </Dialog>
        </div>
      </Card>
      <SensoryPreview />
    </div>
  );
}
