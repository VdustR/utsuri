import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  computeSafeTriangle,
  enableOptics,
  INTERACTIVE_SELECTOR,
  isPointInTriangle,
  OpticsEngine,
  OPTICS_AMBIENT_CLASSES,
  OPTICS_EXEMPT_CLASSES,
  OPTICS_INTERACTIVE_CLASSES,
  OPTICS_MORPH_CLASSES,
  OPTICS_PLANAR_ITEMS,
  parseCornerRadius,
} from "../src/optics/index.ts";
import { computeMorphPillColors } from "../src/optics/engine.ts";
import { contrastRatio, hexToRgb, PRESETS, resolveTheme, rgbToHex } from "../src/tokens/index.ts";

interface MockGlOptions {
  compileOk?: boolean;
  linkOk?: boolean;
}

function createMockOpticsDom(options: MockGlOptions = {}) {
  const { compileOk = true, linkOk = true } = options;
  let compileCount = 0;
  let linkCount = 0;
  let deleteShaderCount = 0;
  let deleteProgramCount = 0;
  let drawCount = 0;
  let getComputedStyleCount = 0;
  let rafId = 1;
  const rafQueue = new Map<number, (time: number) => void>();

  const makeEventTarget = () => {
    const map = new Map<string, Set<EventListenerOrEventListenerObject>>();
    const addCounts = new Map<string, number>();
    return {
      listeners: map,
      addCounts,
      addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
        if (!map.has(type)) map.set(type, new Set());
        map.get(type)!.add(listener);
        addCounts.set(type, (addCounts.get(type) ?? 0) + 1);
      },
      removeEventListener(type: string, listener: EventListenerOrEventListenerObject) {
        map.get(type)?.delete(listener);
      },
      dispatchEvent(event: Event) {
        for (const listener of Array.from(map.get(event.type) ?? [])) {
          if (typeof listener === "function") listener(event);
          else listener.handleEvent(event);
        }
        return !event.defaultPrevented;
      },
    };
  };

  const makeStyle = () => {
    const props = new Map<string, string>();
    return {
      cssText: "",
      position: "",
      transform: "",
      borderTopLeftRadius: "6px",
      borderTopRightRadius: "6px",
      borderBottomRightRadius: "6px",
      borderBottomLeftRadius: "6px",
      setProperty(name: string, value: string) {
        props.set(name, value);
      },
      getPropertyValue(name: string) {
        return props.get(name) ?? "";
      },
      removeProperty(name: string) {
        props.delete(name);
      },
    };
  };

  let lost = false;
  const gl = {
    VERTEX_SHADER: 0x8b31,
    FRAGMENT_SHADER: 0x8b30,
    COMPILE_STATUS: 0x8b81,
    LINK_STATUS: 0x8b82,
    ARRAY_BUFFER: 0x8892,
    STATIC_DRAW: 0x88e4,
    FLOAT: 0x1406,
    COLOR_BUFFER_BIT: 0x4000,
    TRIANGLE_STRIP: 0x0005,
    isContextLost: () => lost,
    createShader: (type: number) => ({ type }),
    shaderSource: () => {},
    compileShader: () => {
      compileCount++;
    },
    getShaderParameter: (_sh: unknown, pname: number) => (pname === 0x8b81 ? compileOk : true),
    deleteShader: () => {
      deleteShaderCount++;
    },
    createProgram: () => ({ id: "prog" }),
    attachShader: () => {},
    linkProgram: () => {
      linkCount++;
    },
    getProgramParameter: (_prog: unknown, pname: number) => (pname === 0x8b82 ? linkOk : true),
    deleteProgram: () => {
      deleteProgramCount++;
    },
    useProgram: () => {},
    createBuffer: () => ({ id: "buf" }),
    bindBuffer: () => {},
    bufferData: () => {},
    deleteBuffer: () => {},
    getAttribLocation: () => 0,
    enableVertexAttribArray: () => {},
    vertexAttribPointer: () => {},
    getUniformLocation: (_prog: unknown, name: string) => ({ name }),
    viewport: () => {},
    clearColor: () => {},
    clear: () => {},
    uniform1i: () => {},
    uniform1f: () => {},
    uniform2f: () => {},
    uniform3f: () => {},
    uniform4f: () => {},
    drawArrays: () => {
      drawCount++;
    },
  };

  const createdCanvases: MockCanvas[] = [];

  class MockElement {
    tagName: string;
    className = "";
    dataset: Record<string, string> = {};
    style = makeStyle();
    hidden = false;
    scrollLeft = 0;
    scrollTop = 0;
    clientLeft = 0;
    clientTop = 0;
    parentElement: MockElement | null = null;
    children: MockElement[] = [];
    private attrs = new Map<string, string>();
    private target = makeEventTarget();
    rect = { left: 0, top: 0, right: 120, bottom: 36, width: 120, height: 36 };

    constructor(tagName = "DIV") {
      this.tagName = tagName;
    }

    get listenerAddCounts() {
      return this.target.addCounts;
    }

    addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
      this.target.addEventListener(type, listener);
    }
    removeEventListener(type: string, listener: EventListenerOrEventListenerObject) {
      this.target.removeEventListener(type, listener);
    }
    dispatchEvent(event: Event) {
      return this.target.dispatchEvent(event);
    }
    getAttribute(name: string) {
      return this.attrs.get(name) ?? null;
    }
    setAttribute(name: string, value: string) {
      this.attrs.set(name, value);
    }
    hasAttribute(name: string) {
      return this.attrs.has(name);
    }
    prepend(child: MockElement) {
      child.parentElement = this;
      this.children.unshift(child);
    }
    append(child: MockElement) {
      child.parentElement = this;
      this.children.push(child);
    }
    remove() {
      if (!this.parentElement) return;
      this.parentElement.children = this.parentElement.children.filter((c) => c !== this);
      this.parentElement = null;
    }
    contains(node: unknown): boolean {
      if (node === this) return true;
      return this.children.some((c) => c.contains(node));
    }
    matches(selector: string) {
      if (selector.includes("disabled") || selector.includes("data-variant")) return false;
      return selector
        .split(",")
        .map((s) => s.trim())
        .some((s) => {
          if (s.startsWith(".")) return this.className.split(/\s+/).includes(s.slice(1).split(":")[0]!);
          return false;
        });
    }
    closest() {
      return null;
    }
    querySelector() {
      return null;
    }
    querySelectorAll() {
      return [] as MockElement[];
    }
    getBoundingClientRect() {
      return this.rect;
    }
    getRootNode() {
      return doc;
    }
  }

  class MockCanvas extends MockElement {
    width = 300;
    height = 150;
    constructor() {
      super("CANVAS");
      createdCanvases.push(this);
    }
    getContext(kind: string) {
      if (kind === "webgl2") return gl;
      if (kind === "2d") {
        return {
          clearRect: () => {},
          drawImage: () => {},
        };
      }
      return null;
    }
  }

  const documentElement = new MockElement("HTML");
  documentElement.style.setProperty("--ut-canvas", "#ffffff");
  documentElement.style.setProperty("--ut-text", "#1f2328");
  documentElement.style.setProperty("--ut-accent", "#0969da");
  documentElement.style.setProperty("--ut-illumination", "#0969da");
  documentElement.style.setProperty("--ut-surface-raised", "#ffffff");

  const body = new MockElement("BODY");
  documentElement.append(body);

  const docTarget = makeEventTarget();
  class MockDocument {
    documentElement = documentElement;
    body = body;
    hidden = false;
    timeline = { currentTime: 0 };
    createElement(tag: string) {
      return tag === "canvas" ? new MockCanvas() : new MockElement(tag.toUpperCase());
    }
    querySelectorAll() {
      return [];
    }
    contains(node: unknown) {
      return documentElement.contains(node);
    }
    addEventListener = docTarget.addEventListener.bind(docTarget);
    removeEventListener = docTarget.removeEventListener.bind(docTarget);
    dispatchEvent = docTarget.dispatchEvent.bind(docTarget);
    getRootNode() {
      return this;
    }
  }
  const doc = new MockDocument();

  const winTarget = makeEventTarget();
  const win = {
    innerWidth: 1440,
    innerHeight: 900,
    devicePixelRatio: 1,
    addEventListener: winTarget.addEventListener.bind(winTarget),
    removeEventListener: winTarget.removeEventListener.bind(winTarget),
    dispatchEvent: winTarget.dispatchEvent.bind(winTarget),
    listenerAddCounts: winTarget.addCounts,
    listeners: winTarget.listeners,
  };

  const prev = {
    document: globalThis.document,
    window: globalThis.window,
    HTMLElement: globalThis.HTMLElement,
    Element: globalThis.Element,
    Node: globalThis.Node,
    Document: globalThis.Document,
    getComputedStyle: globalThis.getComputedStyle,
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
    matchMedia: globalThis.matchMedia,
    IntersectionObserver: globalThis.IntersectionObserver,
    ResizeObserver: globalThis.ResizeObserver,
    MutationObserver: globalThis.MutationObserver,
  };

  Object.assign(globalThis, {
    document: doc,
    window: win,
    HTMLElement: MockElement,
    Element: MockElement,
    Node: MockElement,
    Document: MockDocument,
    getComputedStyle: (el: MockElement) => {
      getComputedStyleCount++;
      return el.style;
    },
    requestAnimationFrame: (cb: (time: number) => void) => {
      const id = rafId++;
      rafQueue.set(id, cb);
      return id;
    },
    cancelAnimationFrame: (id: number) => {
      rafQueue.delete(id);
    },
    matchMedia: () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
    IntersectionObserver: undefined,
    ResizeObserver: undefined,
    MutationObserver: undefined,
  });

  return {
    doc,
    win,
    body,
    documentElement,
    MockElement,
    createdCanvases,
    setContextLost(value: boolean) {
      lost = value;
    },
    flushRaf(time = 16) {
      const entries = [...rafQueue.entries()];
      rafQueue.clear();
      for (const [, cb] of entries) cb(time);
    },
    stats: () => ({
      compileCount,
      linkCount,
      deleteShaderCount,
      deleteProgramCount,
      drawCount,
      getComputedStyleCount,
      pendingRafs: rafQueue.size,
    }),
    restore() {
      Object.assign(globalThis, prev);
    },
  };
}

describe("utsuri/optics", () => {
  test("degrades cleanly to CSS fallback in non-DOM SSR environments", () => {
    const engine = new OpticsEngine();
    engine.setEnabled(true);
    expect(engine.isAvailable).toBe(false);
    expect(engine.isEnabled).toBe(false);
    expect(engine.totalFrames).toBe(0);
  });

  test("computeSafeTriangle and isPointInTriangle guard diagonal submenu travel (right & left)", () => {
    const rightSubmenu = { left: 200, right: 360, top: 80, bottom: 260 };
    const rightTri = computeSafeTriangle({ x: 120, y: 140 }, rightSubmenu, 10);
    // Point traveling diagonally toward the bottom of the right submenu stays inside the safe corridor
    expect(isPointInTriangle({ x: 170, y: 195 }, rightTri)).toBe(true);
    // Point moving straight down away from the submenu exits the safe corridor
    expect(isPointInTriangle({ x: 120, y: 260 }, rightTri)).toBe(false);

    const leftSubmenu = { left: 20, right: 140, top: 80, bottom: 260 };
    const leftTri = computeSafeTriangle({ x: 200, y: 140 }, leftSubmenu, 10);
    expect(isPointInTriangle({ x: 160, y: 190 }, leftTri)).toBe(true);
    expect(isPointInTriangle({ x: 220, y: 240 }, leftTri)).toBe(false);
  });

  test("every .ut-* component class in utsuri/styles.css is explicitly classified in the optics manifest (no silent omissions)", () => {
    const cssPath = resolve(import.meta.dir, "../src/css/components.css");
    const css = readFileSync(cssPath, "utf8");
    const definedClasses = new Set<string>();
    for (const match of css.matchAll(/\.ut-[a-z0-9-]+/g)) {
      definedClasses.add(match[0].slice(1));
    }

    const buckets = [
      ...OPTICS_AMBIENT_CLASSES,
      ...OPTICS_INTERACTIVE_CLASSES,
      ...OPTICS_MORPH_CLASSES,
      ...OPTICS_PLANAR_ITEMS,
      ...OPTICS_EXEMPT_CLASSES,
    ];
    const seen = new Set<string>();
    const duplicates: string[] = [];
    for (const cls of buckets) {
      if (seen.has(cls)) duplicates.push(cls);
      seen.add(cls);
    }

    const unclassified = [...definedClasses].filter((cls) => !seen.has(cls)).sort();
    expect(duplicates).toEqual([]);
    expect(unclassified).toEqual([]);
  });

  test("parseCornerRadius preserves 0px sharp corners, resolves percentages, and engine uses per-corner uRads without falsy fallback", () => {
    expect(parseCornerRadius("0px", 320, 900)).toBe(0);
    expect(parseCornerRadius("14px", 320, 900)).toBe(14);
    expect(parseCornerRadius("50%", 100, 40)).toBe(20);
    expect(parseCornerRadius("", 320, 900)).toBe(0);

    const engineSrc = readFileSync(resolve(import.meta.dir, "../src/optics/engine.ts"), "utf8");
    expect(engineSrc).toContain("uniform vec4 uRads");
    expect(engineSrc).toContain("sdRoundedBox4");
    expect(engineSrc).not.toMatch(/parseFloat\([^)]*\)\s*\|\|/);
  });

  test("utsuri/optics contains no site-specific .site-search-trigger coupling and supports generic data-ut-defer-optics", () => {
    expect(INTERACTIVE_SELECTOR).not.toContain("site-search-trigger");
    const manifestSrc = readFileSync(resolve(import.meta.dir, "../src/optics/manifest.ts"), "utf8");
    const engineSrc = readFileSync(resolve(import.meta.dir, "../src/optics/engine.ts"), "utf8");
    const flipSrc = readFileSync(resolve(import.meta.dir, "../src/optics/flip.ts"), "utf8");
    expect(manifestSrc).not.toContain("site-search-trigger");
    expect(engineSrc).not.toContain("site-search-trigger");
    expect(flipSrc).not.toContain("site-search-trigger");
    expect(engineSrc).toContain('[data-ut-optics="interactive"]');
    expect(engineSrc).toContain("[data-ut-defer-optics]");
    expect(flipSrc).toContain("[data-ut-defer-optics]");
  });

  test("SegmentedControl morph pill derives theme-aware fill and non-clamped polarity-safe rim across all presets", () => {
    const css = readFileSync(resolve(import.meta.dir, "../src/css/components.css"), "utf8");
    const segmentedBlock = css.match(/\.ut-segmented\s*\{[^}]*\}/)?.[0] ?? "";
    expect(segmentedBlock).toContain("background: var(--ut-surface-sunken);");
    expect(segmentedBlock).not.toContain("background: var(--ut-canvas);");

    for (const preset of Object.values(PRESETS)) {
      const theme = resolveTheme(preset);
      const raised = hexToRgb(theme.cssVars["--ut-surface-raised"]!)!;
      const sunken = hexToRgb(theme.cssVars["--ut-surface-sunken"]!)!;
      expect(rgbToHex(theme.optics.surfaceRaised)).toBe(theme.cssVars["--ut-surface-raised"]!);

      const { fill, rim } = computeMorphPillColors(
        theme.optics.surfaceRaised,
        theme.optics.ink,
        theme.optics.isDark,
      );
      expect(fill).toEqual([...raised]);
      // Pill fill separates from the sunken track in every preset, including pure-white GitHub Light
      expect(contrastRatio(fill, sunken)).toBeGreaterThan(1.15);
      // Rim never clamps away into the pill fill in light mode (such as #ffffff in GitHub Light)
      expect(contrastRatio(rim, fill)).toBeGreaterThan(1.5);
      if (!theme.optics.isDark) {
        expect(rim[0]).toBeLessThan(fill[0]);
        expect(rim[1]).toBeLessThan(fill[1]);
        expect(rim[2]).toBeLessThan(fill[2]);
      } else {
        expect(contrastRatio(rim, sunken)).toBeGreaterThan(2.0);
      }
    }

    // Cool dark themes keep their own hue rather than a hardcoded warm gray
    const tokyo = resolveTheme("tokyo-night");
    expect(tokyo.optics.surfaceRaised[2]).toBeGreaterThan(tokyo.optics.surfaceRaised[0]);
  });

  test("falls back cleanly to CSS mode when WebGL2 shader compilation or program linking fails", () => {
    for (const opts of [
      { compileOk: false, linkOk: true },
      { compileOk: true, linkOk: false },
    ]) {
      const env = createMockOpticsDom(opts);
      try {
        const engine = new OpticsEngine();
        expect(engine.isAvailable).toBe(false);
        expect(engine.isEnabled).toBe(false);
        expect(env.documentElement.dataset.utOptics).toBe("off");
        expect(env.documentElement.style.getPropertyValue("--ut-optics-indicator-opacity")).toBe("1");
        expect(env.stats().deleteShaderCount).toBeGreaterThan(0);
        if (!opts.linkOk) expect(env.stats().deleteProgramCount).toBe(1);
      } finally {
        env.restore();
      }
    }
  });

  test("switches to CSS fallback on webglcontextlost and recovers cleanly on webglcontextrestored", () => {
    const env = createMockOpticsDom();
    try {
      const engine = new OpticsEngine();
      const target = new env.MockElement("DIV");
      target.className = "ut-card";
      env.body.append(target);

      const detach = engine.attach(target as unknown as HTMLElement, "ambient");
      const offscreen = env.createdCanvases[0]!;
      const slotCanvas = env.createdCanvases[1]!;
      expect(engine.isAvailable).toBe(true);
      expect(engine.isEnabled).toBe(true);
      expect(slotCanvas.hidden).toBe(false);

      env.setContextLost(true);
      let prevented = false;
      const lostEvent = {
        type: "webglcontextlost",
        defaultPrevented: false,
        preventDefault() {
          prevented = true;
          lostEvent.defaultPrevented = true;
        },
      };
      offscreen.dispatchEvent(lostEvent as unknown as Event);

      expect(prevented).toBe(true);
      expect(engine.isAvailable).toBe(false);
      expect(engine.isEnabled).toBe(false);
      expect(slotCanvas.hidden).toBe(true);
      expect(env.documentElement.dataset.utOptics).toBe("off");
      expect(env.documentElement.style.getPropertyValue("--ut-optics-indicator-opacity")).toBe("1");
      expect(env.stats().pendingRafs).toBe(0);

      const linksBeforeRestore = env.stats().linkCount;
      env.setContextLost(false);
      offscreen.dispatchEvent({ type: "webglcontextrestored", defaultPrevented: false } as Event);

      expect(engine.isAvailable).toBe(true);
      expect(engine.isEnabled).toBe(true);
      expect(slotCanvas.hidden).toBe(false);
      expect(env.documentElement.dataset.utOptics).toBe("on");
      expect(env.documentElement.style.getPropertyValue("--ut-optics-indicator-opacity")).toBe("0");
      expect(env.stats().linkCount).toBe(linksBeforeRestore + 1);
      expect(env.stats().pendingRafs).toBeGreaterThan(0);

      env.flushRaf(32);
      expect(env.stats().drawCount).toBeGreaterThan(0);
      detach();
    } finally {
      env.restore();
    }
  });

  test("ref-counts attach() per element and caches corner radii across animation frames", () => {
    const env = createMockOpticsDom();
    try {
      const engine = new OpticsEngine();
      const target = new env.MockElement("BUTTON");
      target.className = "ut-btn";
      env.body.append(target);

      const detachA = engine.attach(target as unknown as HTMLElement, "interactive");
      const detachB = engine.attach(target as unknown as HTMLElement, "interactive");
      expect(target.children.length).toBe(1);

      // First cleanup keeps the live slot intact; calling it twice is idempotent
      detachA();
      detachA();
      expect(target.children.length).toBe(1);

      // First frame populates cached radii; subsequent frames reuse cache without reading computed styles
      env.flushRaf(16);
      const readsAfterFirstFrame = env.stats().getComputedStyleCount;
      const drawsAfterFirstFrame = env.stats().drawCount;
      expect(drawsAfterFirstFrame).toBe(1);

      engine.updateGlobalPointer(20, 20);
      env.flushRaf(32);
      expect(env.stats().drawCount).toBe(2);
      expect(env.stats().getComputedStyleCount).toBe(readsAfterFirstFrame);

      // setTheme invalidates cached radii so the next frame re-reads once
      engine.setTheme(resolveTheme("gruvbox-dark").optics);
      env.flushRaf(48);
      expect(env.stats().getComputedStyleCount).toBe(readsAfterFirstFrame + 1);

      // Final owner cleanup removes the slot canvas
      detachB();
      expect(target.children.length).toBe(0);
    } finally {
      env.restore();
    }
  });

  test("ref-counts enableOptics() per root so duplicate calls never register duplicate listeners", () => {
    const env = createMockOpticsDom();
    try {
      const root = env.body as unknown as ParentNode;
      const stop1 = enableOptics(root);
      const pointerMoveAdds = env.win.listenerAddCounts.get("pointermove") ?? 0;
      const pointerOverAdds = env.body.listenerAddCounts.get("pointerover") ?? 0;
      expect(pointerMoveAdds).toBe(1);
      expect(pointerOverAdds).toBe(1);

      const stop2 = enableOptics(root);
      expect(env.win.listenerAddCounts.get("pointermove")).toBe(1);
      expect(env.body.listenerAddCounts.get("pointerover")).toBe(1);

      // Releasing the first handle keeps listeners active; calling it twice does not over-decrement
      stop1();
      stop1();
      expect(env.win.listeners.get("pointermove")?.size).toBe(1);

      // Releasing the final handle disconnects listeners cleanly
      stop2();
      expect(env.win.listeners.get("pointermove")?.size ?? 0).toBe(0);
    } finally {
      env.restore();
    }
  });
});
