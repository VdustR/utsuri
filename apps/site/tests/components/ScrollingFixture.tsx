import { useRef, useState } from "react";
import { Button, ScrollArea, SegmentedControl, Swap } from "utsuri";

const modes = [
  { value: "A", label: "A · Contain" },
  { value: "B", label: "B · Chain" },
  { value: "C", label: "C · Context" },
] as const;
type Mode = (typeof modes)[number]["value"];
const outcomes = {
  A: "Scrolling stops at the list. Move outside it to scroll the panel.",
  B: "Scrolling continues from the list to the panel, then to the page.",
  C: "Scrolling continues into the panel and stops there. The page stays put.",
};
const levels = ["List", "Panel", "Page"] as const;
const proofs = [
  "Typography",
  "Color balance",
  "Icon alignment",
  "Focus order",
  "Reading width",
  "Motion timing",
];

export function ScrollingFixture() {
  const [mode, setMode] = useState<Mode>("C");
  const [offsets, setOffsets] = useState([0, 0, 0]);
  const stage = useRef<HTMLDivElement>(null);
  function position(end: "List" | "Panel" | null) {
    for (const region of stage.current?.querySelectorAll<HTMLElement>('[role="region"]') ?? []) {
      region.scrollTo({
        top:
          end && (region.ariaLabel === "List" || (end === "Panel" && region.ariaLabel === "Panel"))
            ? region.scrollHeight
            : 0,
        behavior: "instant",
      });
    }
  }
  return (
    <div className="scrolling-fixture">
      <header>
        <h1 className="ut-display">Scrolling</h1>
        <p>Choose List end and scroll down over the last row. Try Panel end to test the next boundary.</p>
      </header>
      <div className="scrolling-controls">
        <SegmentedControl
          aria-label="Scroll behavior"
          options={modes}
          value={mode}
          onValueChange={(next) => {
            position(null);
            setMode(next);
          }}
        />
        <p aria-live="polite">
          <Swap stateKey={mode} labels={outcomes} />
        </p>
        <dl>
          {levels.map((name, i) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd className="ut-mono">{offsets[i]} px</dd>
            </div>
          ))}
        </dl>
        <div className="scrolling-actions">
          <Button onClick={() => position("List")}>List end</Button>
          <Button onClick={() => position("Panel")}>Panel end</Button>
          <Button variant="ghost" onClick={() => position(null)}>
            Reset
          </Button>
        </div>
      </div>
      <div
        className="scrolling-stage"
        ref={stage}
        onScrollCapture={(event) => {
          const el = event.target;
          if (!(el instanceof HTMLElement)) return;
          const index = levels.findIndex((name) => name === el.ariaLabel);
          if (index === -1) return;
          const top = Math.round(el.scrollTop);
          setOffsets((prev) => prev.map((value, i) => (i === index ? top : value)));
        }}
      >
        <ScrollArea label="Page" height={392} boundary={mode === "A" ? "contain" : undefined}>
          <h2 className="ut-display">Page · Design review</h2>
          <ScrollArea label="Panel" height={278} boundary={mode === "B" ? undefined : "contain"}>
            <h3>Panel · Proofs</h3>
            <ScrollArea label="List" height={154} boundary={mode === "A" ? "contain" : undefined}>
              <ol>
                {Array.from({ length: 12 }, (_, i) => (
                  <li key={i}>
                    <span className="ut-mono">{String(i + 1).padStart(2, "0")}</span>
                    {proofs[i % proofs.length]} · {i < 6 ? "Light" : "Dark"}
                  </li>
                ))}
              </ol>
            </ScrollArea>
            <div className="scrolling-notes">
              <strong>Review notes</strong>
              <p>Check each proof in both themes. Record any differences before approval.</p>
            </div>
          </ScrollArea>
          <div className="scrolling-notes">
            <strong>Next review</strong>
            <p>Compare the approved proofs with the published components.</p>
          </div>
        </ScrollArea>
      </div>
      <footer>
        <a href="/foundations#scrolling">Scrolling guidelines</a> · C uses Utsuri’s recommended boundaries.
        Use Tab to focus a region and arrow keys to scroll it.
      </footer>
    </div>
  );
}
