import { useCallback, useEffect, useRef, useState } from "react";
import {
  Button,
  ButtonGroup,
  Card,
  Input,
  PasswordInput,
  ScatterChart,
  SidebarShell,
  SizeMorph,
  TagInput,
  useRetryableBatch,
  useScrollContinuity,
  type ChartTone,
} from "utsuri";

declare global {
  interface Window {
    __coreBugs?: {
      refs: Record<string, HTMLElement | null>;
      cleanups: string[];
      retryRefs: Array<() => unknown>;
      tagResetCalls: number;
      formAddCounts: number;
    };
  }
}

const ALL_TONES: readonly ChartTone[] = [
  "accent",
  "success",
  "warning",
  "danger",
  "purple",
  "cyan",
  "orange",
  "indigo",
];

function RefHarness() {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const morphRef = useRef<HTMLSpanElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const pwRef = useRef<HTMLInputElement>(null);
  const [narrowShell, setNarrowShell] = useState(false);
  const [wideLabel, setWideLabel] = useState(false);

  const trackedCallback = useCallback((name: string, target: React.RefObject<any>) => {
    return (node: any) => {
      target.current = node;
      if (window.__coreBugs) window.__coreBugs.refs[name] = node;
      return () => {
        target.current = null;
        if (window.__coreBugs) {
          window.__coreBugs.refs[name] = null;
          window.__coreBugs.cleanups.push(name);
        }
      };
    };
  }, []);

  const btnCb = useCallback(trackedCallback("button", buttonRef), [trackedCallback]);
  const groupCb = useCallback(trackedCallback("group", groupRef), [trackedCallback]);
  const cardCb = useCallback(trackedCallback("card", cardRef), [trackedCallback]);
  const morphCb = useCallback(trackedCallback("morph", morphRef), [trackedCallback]);
  const shellCb = useCallback(trackedCallback("shell", shellRef), [trackedCallback]);
  const pwCb = useCallback(trackedCallback("password", pwRef), [trackedCallback]);

  return (
    <section id="ref-harness" className="fixture-stack">
      <Button ref={btnCb} id="ref-btn">
        Ref Button
      </Button>
      <ButtonGroup ref={groupCb} id="ref-group">
        <Button>One</Button>
        <Button>Two</Button>
      </ButtonGroup>
      <Card ref={cardCb} id="ref-card">
        Ref Card
      </Card>
      <div>
        <SizeMorph ref={morphCb} id="ref-morph">
          {wideLabel ? "Expanded Morph Label Content" : "Short"}
        </SizeMorph>
        <button type="button" id="toggle-morph" onClick={() => setWideLabel((v) => !v)}>
          Toggle Morph
        </button>
      </div>
      <div style={{ width: narrowShell ? 320 : 960 }}>
        <SidebarShell
          ref={shellCb}
          id="ref-shell"
          scope="container"
          breakpoint={600}
          sidebar={<div>Sidebar</div>}
          sidebarTitle="Nav"
        >
          <div>Main</div>
        </SidebarShell>
        <button type="button" id="toggle-shell" onClick={() => setNarrowShell((v) => !v)}>
          Toggle Shell Width
        </button>
      </div>
      <form id="pw-form">
        <PasswordInput ref={pwCb} id="ref-pw" aria-label="Secret password" defaultValue="abcdef" />
      </form>
    </section>
  );
}

function FormResetHarness() {
  const [tick, setTick] = useState(0);
  const [mounted, setMounted] = useState(true);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    const orig = form.addEventListener.bind(form);
    form.addEventListener = ((
      type: string,
      listener: EventListenerOrEventListenerObject,
      options?: boolean | AddEventListenerOptions,
    ) => {
      if (type === "reset" && window.__coreBugs) window.__coreBugs.formAddCounts++;
      return orig(type, listener, options);
    }) as typeof form.addEventListener;
    return () => {
      form.addEventListener = orig;
    };
  }, []);

  return (
    <section id="form-reset-harness">
      <form ref={formRef} id="reset-form">
        {mounted && (
          <TagInput
            label="Labels"
            name="labels"
            defaultValue={["initial"]}
            onValueChange={() => {
              if (window.__coreBugs) window.__coreBugs.tagResetCalls++;
            }}
          />
        )}
      </form>
      <button type="button" id="rerender-reset" onClick={() => setTick((t) => t + 1)}>
        Rerender {tick}
      </button>
      <button
        type="button"
        id="reset-and-unmount"
        onClick={() => {
          formRef.current?.reset();
          setMounted(false);
        }}
      >
        Reset and Unmount
      </button>
    </section>
  );
}

function RetryAndScrollHarness() {
  const batch = useRetryableBatch<string>();
  const [noise, setNoise] = useState(0);
  const [items, setItems] = useState([
    { id: "m1", h: 80 },
    { id: "m2", h: 80 },
    { id: "m3", h: 80 },
  ]);
  const [secretType, setSecretType] = useState<"password" | "text">("password");
  const { viewportRef } = useScrollContinuity<HTMLDivElement>("chat", true);

  useEffect(() => {
    window.__coreBugs?.retryRefs.push(batch.retry);
  });

  return (
    <section id="hooks-harness" className="fixture-stack">
      <button type="button" id="bump-noise" onClick={() => setNoise((n) => n + 1)}>
        Noise {noise}
      </button>
      <div
        ref={viewportRef}
        id="scroll-viewport"
        style={{ height: 120, overflowY: "auto", border: "1px solid var(--ut-border)" }}
      >
        {items.map((item) => (
          <div key={item.id} id={item.id} style={{ height: item.h, flexShrink: 0 }}>
            {item.id}
          </div>
        ))}
      </div>
      <button
        type="button"
        id="append-child"
        onClick={() => setItems((prev) => [...prev, { id: `m${prev.length + 1}`, h: 80 }])}
      >
        Append
      </button>
      <button
        type="button"
        id="grow-last"
        onClick={() =>
          setItems((prev) => prev.map((it, idx) => (idx === prev.length - 1 ? { ...it, h: it.h + 120 } : it)))
        }
      >
        Grow Last
      </button>
      <Input id="secret-latch-input" type={secretType} aria-label="Token" />
      <button
        type="button"
        id="toggle-secret-type"
        onClick={() => setSecretType((t) => (t === "password" ? "text" : "password"))}
      >
        Toggle Type
      </button>
      <div id="scatter-8-tones">
        <ScatterChart
          aria-label="All 8 tones"
          data={ALL_TONES.map((tone, i) => ({
            label: tone,
            x: (i + 1) * 10,
            y: (i + 1) * 5,
            tone,
          }))}
        />
      </div>
    </section>
  );
}

export function CoreBugs() {
  const [showRefs, setShowRefs] = useState(true);
  if (typeof window !== "undefined" && !window.__coreBugs) {
    window.__coreBugs = {
      refs: {},
      cleanups: [],
      retryRefs: [],
      tagResetCalls: 0,
      formAddCounts: 0,
    };
  }
  return (
    <div className="fixture-stack">
      <button type="button" id="toggle-refs" onClick={() => setShowRefs((v) => !v)}>
        Toggle Refs
      </button>
      {showRefs && <RefHarness />}
      <FormResetHarness />
      <RetryAndScrollHarness />
    </div>
  );
}
