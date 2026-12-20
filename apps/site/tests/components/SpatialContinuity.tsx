import { useMemo, useRef, useState } from "react";
import { AlertDialog, Button, Card, ScrollArea, SegmentedControl, VirtualList } from "utsuri";

const views = [
  { value: "studio", label: "Studio" },
  { value: "review", label: "Review" },
] as const;
const events = ["Palette updated", "Contrast checked", "Proof exported", "New comment", "Revision saved"];
const initial = ["Morning light", "Ink on paper", "Evening sky"];

function ReadingPosition() {
  const [view, setView] = useState<"studio" | "review">("studio");
  const [counts, setCounts] = useState({ studio: 18, review: 12 });
  return (
    <Card id="reading">
      <h2 className="ut-display">Return to a conversation</h2>
      <p>
        Scroll halfway, switch views and come back. Add a message while reading, then try again at the bottom.
      </p>
      <SegmentedControl aria-label="Conversation" options={views} value={view} onValueChange={setView} />
      <ScrollArea positionKey={view} followEnd label="Conversation history" height={208}>
        {Array.from({ length: counts[view] }, (_, i) => (
          <div key={view + i} className="continuity-entry">
            <span className="ut-mono">{String(i + 1).padStart(2, "0")}</span>
            <span>{events[(i + (view === "studio" ? 0 : 2)) % events.length]}</span>
          </div>
        ))}
      </ScrollArea>
      <div className="continuity-actions">
        <Button onClick={() => setCounts((prev) => ({ ...prev, [view]: prev[view] + 1 }))}>
          Add message
        </Button>
        <output>{counts[view]} messages</output>
      </div>
    </Card>
  );
}

function Records() {
  const [added, setAdded] = useState(0);
  const [batch, setBatch] = useState("5");
  const items = useMemo(
    () => Array.from({ length: 120 + added }, (_, i) => ({ id: 500 + i - added })),
    [added],
  );
  return (
    <Card id="records">
      <h2 className="ut-display">Keep a record in view</h2>
      <p>Choose a batch size. Insert older records above the list and watch the first visible number.</p>
      <SegmentedControl
        aria-label="Batch size"
        options={["5", "10", "20"].map((value) => ({ value, label: value + " rows" }))}
        value={batch}
        onValueChange={setBatch}
      />
      <VirtualList
        items={items}
        estimateSize={52}
        height={208}
        renderItem={(item) => (
          <div className="continuity-entry">
            <span className="ut-mono">#{item.id}</span>
            <span>{events[Math.abs(item.id) % events.length]}</span>
          </div>
        )}
      />
      <div className="continuity-actions">
        <Button onClick={() => setAdded((n) => n + Number(batch))}>Insert records</Button>
        <output>{items.length} records</output>
      </div>
    </Card>
  );
}

function FocusReturn() {
  const [items, setItems] = useState(initial);
  const [pending, setPending] = useState<string | null>(null);
  const actions = useRef(new Map<string, HTMLButtonElement>());
  const reset = useRef<HTMLButtonElement>(null);
  const destination = useRef<HTMLButtonElement | null>(null);
  return (
    <Card id="return">
      <h2 className="ut-display">Return after a decision</h2>
      <p>
        Cancel to revisit the same button. Confirm to move to the next saved view, the previous view or Reset
        when the list is empty.
      </p>
      <ul>
        {items.map((name) => (
          <li key={name}>
            <span>{name}</span>
            <button
              className="ut-btn"
              data-variant="ghost"
              type="button"
              aria-label={"Remove " + name}
              ref={(node) => {
                if (!node) return;
                actions.current.set(name, node);
                return () => {
                  actions.current.delete(name);
                };
              }}
              onClick={(event) => {
                destination.current = event.currentTarget;
                setPending(name);
              }}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
      <div className="continuity-actions">
        <button className="ut-btn" type="button" ref={reset} onClick={() => setItems(initial)}>
          Reset
        </button>
        <output>{items.length} saved views</output>
      </div>
      <AlertDialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
        finalFocus={destination}
        title="Remove saved view?"
        description={pending ?? "Choose a saved view."}
        confirmLabel="Remove"
        confirmVariant="danger"
        onConfirm={() => {
          if (pending === null) return;
          const index = items.indexOf(pending);
          const neighbor = items[index + 1] ?? items[index - 1];
          destination.current = (neighbor && actions.current.get(neighbor)) || reset.current;
          setItems(items.filter((item) => item !== pending));
        }}
      />
    </Card>
  );
}

export function SpatialContinuity() {
  return (
    <div className="continuity-fixture">
      <header>
        <h1 className="ut-display">Spatial continuity</h1>
        <p>Follow your place through a change in context, content or focus.</p>
      </header>
      <ReadingPosition />
      <Records />
      <FocusReturn />
      <a href="/foundations#interaction">Visit Foundations, then use Back to return here</a>
    </div>
  );
}
