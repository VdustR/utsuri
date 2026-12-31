import { hexToRgb, relativeLuminance } from "../tokens/oklch.js";
import { frameSeconds } from "./timing.js";
import { enableFlip, PROTECTED_HIGHLIGHT } from "./flip.js";
import {
  AMBIENT_SELECTOR,
  INTERACTIVE_SELECTOR,
  MORPH_SELECTOR,
  PLANAR_CONTAINER_SELECTOR,
} from "./manifest.js";

export type OpticsMode = "ambient" | "interactive" | "morph";

const maxSlotPixels = 2_097_152;
const lightProfiles = { satin: 2, facet: 3, water: 4, signal: 5, energy: 6, meter: 7, holo: 8 } as const;
type LightProfile = keyof typeof lightProfiles;

export interface OpticsTelemetry {
  enabled: boolean;
  fps: number;
  activeSlots: number;
  totalFrames: number;
}

export interface OpticsThemeInput {
  isDark: boolean;
  ink: readonly [number, number, number];
  accent: readonly [number, number, number];
  illumination?: readonly [number, number, number];
  surfaceRaised?: readonly [number, number, number];
}

export function computeMorphPillColors(
  surfaceRaised: readonly [number, number, number],
  ink: readonly [number, number, number],
  isDark: boolean,
): { fill: [number, number, number]; rim: [number, number, number] } {
  const rimStrength = isDark ? 0.24 : 0.28;
  const fill: [number, number, number] = [surfaceRaised[0], surfaceRaised[1], surfaceRaised[2]];
  const rim: [number, number, number] = [
    fill[0] + (ink[0] - fill[0]) * rimStrength,
    fill[1] + (ink[1] - fill[1]) * rimStrength,
    fill[2] + (ink[2] - fill[2]) * rimStrength,
  ];
  return { fill, rim };
}

const VS = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

// Single Studio Specular shader: grazing Fresnel rim + subtle pointer wash + optional caustic ripple + SDF morph pill
const FS = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 fragColor;

uniform vec2 uSize;
uniform vec4 uRads;     // topLeft, topRight, bottomRight, bottomLeft
uniform int uKind;      // 0: ambient/interactive surface, 1: morph pill, 2–8: shaped ambient light
uniform vec4 uTabA;
uniform vec4 uTabB;
uniform float uTabBlend;
uniform vec2 uPtr;
uniform vec3 uClick;    // cx, cy, age
uniform float uHover;
uniform float uProx;    // Fluent Reveal proximity intensity (0..1)
uniform float uIsDark;
uniform float uInteractive; // 0.0: ambient container, 1.0: interactive control
uniform vec3 uInk;
uniform vec3 uAccent;
uniform vec3 uIllumination;
uniform vec3 uSurfaceRaised;

float sdRoundedBox(vec2 p, vec2 b, float r) {
  float cr = min(r, min(b.x, b.y));
  vec2 q = abs(p) - b + cr;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - cr;
}

float sdRoundedBox4(vec2 p, vec2 b, vec4 r) {
  float cr = p.x > 0.0
    ? (p.y > 0.0 ? r.z : r.y)
    : (p.y > 0.0 ? r.w : r.x);
  cr = min(cr, min(b.x, b.y));
  vec2 q = abs(p) - b + cr;
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - cr;
}

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / max(k, 0.001);
  return min(a, b) - h * h * k * 0.25;
}

void main() {
  vec2 px = vUv * uSize;
  vec2 center = uSize * 0.5;

  if (uKind == 1) {
    if (uTabB.z <= 0.0 || uTabB.w <= 0.0) { fragColor = vec4(0.0); return; }
    float k = sin(uTabBlend * 3.14159265) * 12.0;
    float dA = sdRoundedBox(px - mix(uTabA.xy, uTabB.xy, pow(uTabBlend, 1.5)), uTabA.zw, uRads.x);
    float dB = sdRoundedBox(px - mix(uTabA.xy, uTabB.xy, 1.0 - pow(1.0 - uTabBlend, 1.5)), uTabB.zw, uRads.x);
    float dT = k > 0.25
      ? smin(dA, dB, k)
      : sdRoundedBox(px - mix(uTabA.xy, uTabB.xy, uTabBlend), mix(uTabA.zw, uTabB.zw, uTabBlend), uRads.x);
    if (dT > 2.5) { fragColor = vec4(0.0); return; }
    float mask = 1.0 - smoothstep(-0.75, 0.75, dT);
    vec3 pill = uSurfaceRaised;
    float rimBand = 1.0 - smoothstep(0.0, 1.35, abs(dT + 0.35));
    float rimStrength = uIsDark > 0.5 ? 0.24 : 0.28;
    vec3 col = mix(pill, uInk, rimBand * rimStrength);
    if (uIsDark > 0.5) {
      float curY = mix(uTabA.y, uTabB.y, uTabBlend);
      float curH = max(1.0, mix(uTabA.w, uTabB.w, uTabBlend));
      float topEdge = (1.0 - smoothstep(0.0, 1.6, abs(dT + 0.5))) * smoothstep(0.0, 1.0, (curY - px.y) / curH);
      col = mix(col, vec3(1.0), topEdge * 0.08);
    }
    float shadowMask = (1.0 - mask) * (1.0 - uIsDark) * (1.0 - smoothstep(0.0, 2.2, dT)) * 0.14;
    vec3 outRgb = col * mask + uInk * shadowMask;
    float outAlpha = clamp(mask + shadowMask, 0.0, 1.0);
    fragColor = vec4(outRgb, outAlpha);
    return;
  }

  if (uKind >= 2) {
    vec2 delta = px - uPtr;
    float nearLight = uHover * exp(-dot(delta, delta) / 8600.0);
    vec2 uv = vUv + (0.5 - uPtr / uSize) * (0.27 * uHover);
    float alpha;
    if (uKind == 2) {
      float band = uv.x + uv.y * 0.40 - 0.63;
      alpha = 0.23 * exp(-band * band * 12.0) + 0.22 * nearLight;
    } else if (uKind == 3) {
      float plane = uv.x + uv.y * 0.36;
      float cut = smoothstep(0.55, 0.556, plane);
      float edge = 1.0 - smoothstep(0.0, 0.012, abs(plane - 0.55));
      float face = smoothstep(0.32, 0.326, uv.x - uv.y * 0.4);
      alpha = 0.23 * (1.0 - cut) + 0.14 * face + 0.30 * edge + 0.15 * nearLight;
    } else if (uKind == 4) {
      vec2 p = uv * vec2(9.0, 7.0) + delta * (0.009 * nearLight);
      float wave = sin(p.y + 1.4 * sin(p.x)) + 0.52 * cos(1.7 * p.x + p.y);
      float ridge = exp(-wave * wave * 15.0);
      alpha = 0.06 + (0.15 + nearLight * 0.33) * ridge + nearLight * 0.15;
    } else if (uKind == 6) {
      float cell = fract((uSize.y - px.y) / 10.0);
      float lip = smoothstep(0.65, 0.98, cell);
      alpha = 0.17 * lip + 0.33 * nearLight + 0.10 * vUv.x;
    } else if (uKind == 7) {
      float tick = 1.0 - smoothstep(0.0, 1.0, mod(uSize.y - px.y, 11.4));
      alpha = 0.16 * tick + 0.25 * nearLight;
    } else if (uKind == 8) {
      float diagonal = uv.x - uv.y * 0.46 + nearLight * 0.12;
      float reflection = exp(-pow(abs(diagonal - 0.28) * 9.0, 2.0));
      float rim = exp(-pow(abs(diagonal - 0.41) * 80.0, 2.0));
      alpha = 0.24 * reflection + 0.2 * rim + 0.18 * nearLight;
    } else {
      float beam = exp(-delta.x * delta.x / 190.0) * uHover;
      alpha = 0.24 * beam;
      fragColor = vec4(mix(uAccent, vec3(1.0), 0.18) * alpha, alpha);
      return;
    }
    fragColor = vec4(vec3(alpha), alpha);
    return;
  }

  vec2 lp = px - center;
  float d = sdRoundedBox4(lp, center - vec2(0.5), uRads);
  if (d > 0.5) { fragColor = vec4(0.0); return; }

  vec3 hi = vec3(1.0);
  vec3 outCol = vec3(0.0);
  float outA = 0.0;

  // Curated Studio Specular: Atelier 1.55px precision + Fluent 185px proximity + interactive glint
  float bevelW = mix(1.55, 1.85, uInteractive);
  float shininess = mix(16.0, 12.0, uInteractive);
  float falloffR = 185.0;

  // 1. Linear-inspired bell-curve top specular lip (peaks at center, tapers cleanly to corners)
  float xNorm = clamp(lp.x / max(1.0, center.x), -1.0, 1.0);
  float topBell = cos(xNorm * 1.5708);
  float topLip = smoothstep(-2.0, -0.2, d) * clamp((-lp.y / max(1.0, center.y)), 0.0, 1.0) * topBell;
  float lipBase = uIsDark > 0.5 ? 0.21 : 0.055;
  float baseA = topLip * lipBase * max(0.42, max(uHover, uProx * 0.7));
  vec3 warmHi = mix(hi, uInk, uIsDark > 0.5 ? 0.25 : 0.65);
  outCol += (uIsDark > 0.5 ? warmHi : uInk) * baseA;
  outA += baseA;

  // 2. 2.5D SDF Bevel Normal + Fluent Reveal Proximity Border Lighting
  float lightStrength = max(uHover, uProx * 0.88);
  if (lightStrength > 0.004) {
    float eps = 0.75;
    vec2 bHalf = center - vec2(0.5);
    float gx = sdRoundedBox4(lp + vec2(eps, 0.0), bHalf, uRads) - sdRoundedBox4(lp - vec2(eps, 0.0), bHalf, uRads);
    float gy = sdRoundedBox4(lp + vec2(0.0, eps), bHalf, uRads) - sdRoundedBox4(lp - vec2(0.0, eps), bHalf, uRads);
    vec2 grad = normalize(vec2(gx, gy) + vec2(0.0001));

    float bevelMask = 1.0 - smoothstep(0.0, bevelW, abs(d + 0.75));
    float bevelSlope = clamp(1.0 + d / max(1.8, bevelW), 0.0, 1.0) * 0.86;
    vec3 N = normalize(vec3(grad * bevelSlope, sqrt(max(0.04, 1.0 - bevelSlope * bevelSlope))));
    vec3 L = normalize(vec3(uPtr - px, 56.0));
    vec3 V = vec3(0.0, 0.0, 1.0);
    vec3 H = normalize(L + V);

    float dist = length(px - uPtr);
    float falloff = exp(-dist / falloffR);

    // Ambient containers stay warm monochrome; interactive controls gain subtle tinted refraction
    vec3 ambientTint = uIsDark > 0.5 ? warmHi : uInk;
    vec3 interactiveTint = uIsDark > 0.5 ? mix(warmHi, uIllumination, 0.34) : mix(uIllumination, uInk, 0.28);
    vec3 specTint = mix(ambientTint, interactiveTint, uInteractive);

    float spec = pow(max(0.0, dot(N, H)), shininess) * bevelMask * falloff * lightStrength;
    float specGain = mix(uIsDark > 0.5 ? 0.66 : 0.24, uIsDark > 0.5 ? 0.80 : 0.34, uInteractive);
    float rimA = spec * specGain;
    outCol += specTint * rimA;
    outA += rimA;

    // Crisp 1px Reveal hairline border illuminated by shared proximity light
    float revealLine = (1.0 - smoothstep(0.0, 1.15, abs(d + 0.4))) * falloff * lightStrength;
    float revA = revealLine * mix(uIsDark > 0.5 ? 0.36 : 0.12, uIsDark > 0.5 ? 0.44 : 0.17, uInteractive);
    outCol += specTint * revA;
    outA += revA;

    // Restrained interior grazing wash (only when directly hovered)
    if (uHover > 0.004) {
      float washGain = mix(uIsDark > 0.5 ? 0.038 : 0.016, uIsDark > 0.5 ? 0.068 : 0.026, uInteractive);
      float wash = exp(-dist / falloffR) * uHover * washGain;
      outCol += specTint * wash;
      outA += wash;
    }
  }

  // Click caustic wave (only fed by "interactive" slots)
  if (uClick.z > 0.001 && uClick.z < 1.0) {
    float waveR = uClick.z * max(uSize.x, uSize.y) * 0.9;
    float dist = length(px - uClick.xy);
    float ring = exp(-pow((dist - waveR) / 15.0, 2.0)) * (1.0 - uClick.z) * (uIsDark > 0.5 ? 0.30 : 0.14);
    outCol += mix(hi, uIllumination, 0.45) * ring;
    outA += ring;
  }

  fragColor = vec4(outCol, clamp(outA, 0.0, 0.85));
}`;

interface SlotRecord {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  mode: OpticsMode;
  kind: number;
  refCount: number;
  visible: boolean;
  hover: number;
  targetHover: number;
  prox: number;
  targetProx: number;
  ptrX: number;
  ptrY: number;
  clickX: number;
  clickY: number;
  clickAge: number;
  tabA: [number, number, number, number];
  tabB: [number, number, number, number];
  tabBlend: number;
  radii: [number, number, number, number] | null;
  lastWidth: number;
  lastHeight: number;
  dirty: boolean;
  cleanup: () => void;
}

export function parseCornerRadius(value: string, width: number, height: number): number {
  const trimmed = value.trim();
  const n = Number.parseFloat(trimmed);
  if (!Number.isFinite(n) || n <= 0) return 0;
  if (trimmed.endsWith("%")) {
    return (Math.min(width, height) * n) / 100;
  }
  return n;
}

function isElementDisabled(el: HTMLElement): boolean {
  try {
    return (
      el.matches(":disabled, [aria-disabled='true'], [data-disabled]") ||
      Boolean(el.closest("fieldset:disabled, [data-ut-disabled='true']"))
    );
  } catch {
    return (
      el.hasAttribute("disabled") ||
      el.getAttribute("aria-disabled") === "true" ||
      el.hasAttribute("data-disabled")
    );
  }
}

export class OpticsEngine {
  private offscreen: HTMLCanvasElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private buffer: WebGLBuffer | null = null;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private contextLost = false;
  private syncedFallback = false;
  private explicitTheme = false;
  private slots = new Map<HTMLElement, SlotRecord>();
  private readonly slotSizes =
    typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver((entries) => {
          for (const entry of entries) {
            const { target, contentRect } = entry;
            const slot = target.parentElement && this.slots.get(target.parentElement);
            if (slot?.canvas !== target) continue;
            if (
              slot.lastWidth > 0 &&
              Math.abs(contentRect.width - slot.lastWidth) < 0.01 &&
              Math.abs(contentRect.height - slot.lastHeight) < 0.01
            ) {
              continue;
            }
            slot.radii = null;
            if (slot.mode === "morph") this.syncMorphSlot(slot, true, false);
            slot.dirty = true;
            this.wake();
          }
        });
  private observer: IntersectionObserver | null = null;
  private raf: number | null = null;
  private lastFrameTime = 0;
  private enabled = false;
  private requested: boolean | undefined;
  private readonly motion =
    typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  private readonly colorScheme =
    typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: light)") : null;
  private readonly refresh = () => this.updateEnabled();
  private readonly onColorSchemeChange = () => {
    if (this.explicitTheme) return;
    this.readThemeFromDom();
    this.slots.forEach((s) => {
      s.radii = null;
      s.dirty = true;
    });
    this.wake();
  };
  private readonly onContextLost = (event: Event) => {
    event.preventDefault();
    this.contextLost = true;
    this.program = null;
    this.buffer = null;
    this.u = {};
    this.syncedFallback = true;
    this.updateEnabled();
    this.syncRootFlags();
  };
  private readonly onContextRestored = () => {
    this.contextLost = false;
    const gl =
      this.offscreen?.getContext("webgl2", {
        alpha: true,
        antialias: false,
        premultipliedAlpha: true,
      }) ?? this.gl;
    if (!gl || !this.initProgram(gl)) {
      this.failGL();
      return;
    }
    this.gl = gl;
    this.slots.forEach((s) => {
      s.radii = null;
      s.dirty = true;
    });
    this.updateEnabled();
    if (this.syncedFallback || this.requested !== undefined) {
      this.syncRootFlags();
      this.syncedFallback = false;
    }
  };
  private isDark = 1;
  private ink: [number, number, number] = [0.92, 0.86, 0.7];
  private accent: [number, number, number] = [0.84, 0.6, 0.13];
  private illumination: OpticsThemeInput["accent"] = this.accent;
  private surfaceRaised: [number, number, number] = [0.24, 0.23, 0.21];
  private listeners = new Set<(telemetry: OpticsTelemetry) => void>();
  public totalFrames = 0;

  constructor(private readonly host?: Element) {
    if (typeof document === "undefined") return;
    this.readThemeFromDom();
    this.initGL();
    if (typeof IntersectionObserver !== "undefined") {
      this.observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          const slot = this.slots.get(entry.target as HTMLElement);
          if (slot && slot.visible !== entry.isIntersecting) {
            slot.visible = entry.isIntersecting;
            if (slot.visible) {
              if (slot.mode === "morph" && slot.tabB[2] === 0) {
                this.syncMorphSlot(slot, true, false);
              }
              slot.dirty = true;
              this.wake();
            }
          }
        }
      });
    }
    this.updateEnabled();
  }

  private readThemeFromDom(): void {
    if (typeof document === "undefined" || typeof getComputedStyle !== "function") return;
    const styles = getComputedStyle(this.host ?? document.documentElement);
    const read = (name: string) => hexToRgb(styles.getPropertyValue(name));
    const canvas = read("--ut-canvas");
    if (canvas) this.isDark = relativeLuminance(canvas) < 0.35 ? 1 : 0;
    this.ink = [...(read("--ut-text") ?? this.ink)];
    this.accent = [...(read("--ut-accent") ?? this.accent)];
    this.illumination = read("--ut-illumination") ?? this.accent;
    this.surfaceRaised = [...(read("--ut-surface-raised") ?? (this.isDark ? [0.24, 0.23, 0.21] : [1, 1, 1]))];
  }

  private syncRootFlags(): void {
    if (typeof document === "undefined") return;
    if (this.host) {
      if (this.host instanceof HTMLElement)
        this.host.style.setProperty("--ut-optics-indicator-opacity", this.enabled ? "0" : "1");
      return;
    }
    document.documentElement.dataset.utOptics = this.enabled ? "on" : "off";
    // Inherited CSS custom property pierces all Shadow DOM boundaries cleanly
    document.documentElement.style.setProperty("--ut-optics-indicator-opacity", this.enabled ? "0" : "1");
  }

  private failGL(): void {
    if (this.gl) {
      if (this.buffer) this.gl.deleteBuffer(this.buffer);
      if (this.program) this.gl.deleteProgram(this.program);
    }
    if (this.offscreen) {
      this.offscreen.removeEventListener("webglcontextlost", this.onContextLost);
      this.offscreen.removeEventListener("webglcontextrestored", this.onContextRestored);
    }
    this.program = null;
    this.buffer = null;
    this.u = {};
    this.gl = null;
    this.offscreen = null;
    this.contextLost = false;
    this.enabled = false;
    this.syncedFallback = true;
    this.updateEnabled();
    this.syncRootFlags();
  }

  private initProgram(gl: WebGL2RenderingContext): boolean {
    const compile = (type: number, src: string): WebGLShader | null => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VS);
    const fs = compile(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return false;
    }

    const prog = gl.createProgram();
    if (!prog) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return false;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return false;
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    if (!buf) {
      gl.deleteProgram(prog);
      return false;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "aPos");
    if (loc < 0) {
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      return false;
    }
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.program = prog;
    this.buffer = buf;
    this.u = {};
    for (const name of [
      "uSize",
      "uRads",
      "uKind",
      "uTabA",
      "uTabB",
      "uTabBlend",
      "uPtr",
      "uClick",
      "uHover",
      "uProx",
      "uIsDark",
      "uInteractive",
      "uInk",
      "uAccent",
      "uIllumination",
      "uSurfaceRaised",
    ]) {
      this.u[name] = gl.getUniformLocation(prog, name);
    }
    return true;
  }

  private initGL(): void {
    this.offscreen = document.createElement("canvas");
    const gl = this.offscreen.getContext("webgl2", {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
    });
    if (!gl) {
      this.offscreen = null;
      return;
    }
    this.gl = gl;
    if (!this.initProgram(gl)) {
      this.failGL();
      return;
    }
    this.offscreen.addEventListener("webglcontextlost", this.onContextLost);
    this.offscreen.addEventListener("webglcontextrestored", this.onContextRestored);
  }

  get isAvailable(): boolean {
    return this.gl !== null && !this.contextLost;
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  onTelemetry(listener: (telemetry: OpticsTelemetry) => void): () => void {
    this.listeners.add(listener);
    listener({
      enabled: this.enabled,
      fps: 0,
      activeSlots: 0,
      totalFrames: this.totalFrames,
    });
    return () => this.listeners.delete(listener);
  }

  setTheme(theme: OpticsThemeInput): void {
    this.explicitTheme = true;
    this.isDark = theme.isDark ? 1 : 0;
    this.ink = [theme.ink[0], theme.ink[1], theme.ink[2]];
    this.accent = [...theme.accent];
    this.illumination = [...(theme.illumination ?? theme.accent)];
    if (theme.surfaceRaised) {
      this.surfaceRaised = [theme.surfaceRaised[0], theme.surfaceRaised[1], theme.surfaceRaised[2]];
    } else if (typeof document !== "undefined" && typeof getComputedStyle === "function") {
      const styles = getComputedStyle(this.host ?? document.documentElement);
      const raised = hexToRgb(styles.getPropertyValue("--ut-surface-raised"));
      this.surfaceRaised = [...(raised ?? (this.isDark ? [0.24, 0.23, 0.21] : [1, 1, 1]))];
    } else {
      this.surfaceRaised = this.isDark ? [0.24, 0.23, 0.21] : [1, 1, 1];
    }
    this.slots.forEach((s) => {
      s.radii = null;
      s.dirty = true;
    });
    this.wake();
  }

  setEnabled(on: boolean): void {
    this.requested = on;
    this.updateEnabled();
  }

  private updateEnabled(): void {
    if (typeof document === "undefined") return;
    const owner = this.host ?? document.documentElement;
    const on = this.requested ?? owner.getAttribute("data-ut-optics") !== "off";
    this.enabled = on && this.gl !== null && !this.contextLost && !this.prefersReducedMotion();
    if (this.requested !== undefined) this.syncRootFlags();
    this.slots.forEach((s) => {
      if (!this.enabled || document.hidden) {
        s.hover = s.targetHover = s.prox = s.targetProx = 0;
        s.clickAge = s.tabBlend = 1;
        s.ctx.clearRect(0, 0, s.canvas.width, s.canvas.height);
      }
      s.canvas.hidden = !this.enabled;
      s.dirty = true;
    });
    if (this.enabled && !document.hidden) {
      this.wake();
    } else {
      if (this.raf !== null) cancelAnimationFrame(this.raf);
      this.raf = null;
      this.emitTelemetry(0, 0);
    }
  }

  private resolveRadii(s: SlotRecord, width: number, height: number): [number, number, number, number] {
    const surface = s.mode === "morph" ? s.el.querySelector(".ut-segmented-indicator") : s.el;
    const cs = getComputedStyle(surface ?? s.el);
    return [
      parseCornerRadius(cs.borderTopLeftRadius, width, height),
      parseCornerRadius(cs.borderTopRightRadius, width, height),
      parseCornerRadius(cs.borderBottomRightRadius, width, height),
      parseCornerRadius(cs.borderBottomLeftRadius, width, height),
    ];
  }

  private isInitiallyVisible(el: HTMLElement): boolean {
    if (!this.observer) return true;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    if (typeof window === "undefined") return true;
    return (
      rect.bottom >= 0 && rect.top <= window.innerHeight && rect.right >= 0 && rect.left <= window.innerWidth
    );
  }

  attach(el: HTMLElement, mode: OpticsMode, profile?: LightProfile): () => void {
    if (!this.gl) return () => {};
    if (mode === "ambient" && el.matches(".ut-chart-surface[data-direct]")) profile ??= "signal";
    const existing = this.slots.get(el);
    if (existing) {
      existing.refCount++;
      let released = false;
      return () => {
        if (released) return;
        released = true;
        this.detach(el);
      };
    }

    if (getComputedStyle(el).position === "static") {
      el.style.position = "relative";
    }
    const canvas = document.createElement("canvas");
    canvas.className = "ut-optics-slot";
    // Defensive inline positioning prevents layout feedback loops even if CSS fails to load
    canvas.style.cssText =
      "position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:inherit;";
    canvas.hidden = !this.enabled;
    el.prepend(canvas);
    const ctx = canvas.getContext("2d")!;

    const onEnter = (e: PointerEvent) => {
      if (!this.enabled || e.pointerType === "touch" || isElementDisabled(el)) return;
      const r = canvas.getBoundingClientRect();
      slot.ptrX = e.clientX - r.left;
      slot.ptrY = e.clientY - r.top;
      slot.targetHover = 1;
      this.wake();
    };
    const onMove = (e: PointerEvent) => {
      if (!this.enabled || e.pointerType === "touch" || isElementDisabled(el)) return;
      const r = canvas.getBoundingClientRect();
      slot.ptrX = e.clientX - r.left;
      slot.ptrY = e.clientY - r.top;
      slot.dirty = true;
      this.wake();
    };
    const onLeave = () => {
      slot.targetHover = 0;
      this.wake();
    };
    const onClick = (e: MouseEvent) => {
      if (!this.enabled || e.button !== 0 || isElementDisabled(el)) return;
      const r = canvas.getBoundingClientRect();
      slot.clickX = e.detail ? e.clientX - r.left : r.width / 2;
      slot.clickY = e.detail ? e.clientY - r.top : r.height / 2;
      slot.clickAge = 0.002;
      this.wake();
    };

    const onScroll = () => {
      if (!this.enabled) return;
      canvas.style.transform =
        el.scrollLeft || el.scrollTop ? `translate3d(${el.scrollLeft}px, ${el.scrollTop}px, 0)` : "";
    };
    if (mode === "ambient" || mode === "interactive") {
      el.addEventListener("pointerenter", onEnter);
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerleave", onLeave);
      el.addEventListener("pointercancel", onLeave);
      el.addEventListener("scroll", onScroll, { passive: true });
    }
    if (mode === "interactive") {
      el.addEventListener("click", onClick);
    }

    const slot: SlotRecord = {
      el,
      canvas,
      ctx,
      mode,
      kind: mode === "morph" ? 1 : mode === "ambient" && profile ? lightProfiles[profile] : 0,
      refCount: 1,
      visible: this.isInitiallyVisible(el),
      hover: 0,
      targetHover: 0,
      prox: 0,
      targetProx: 0,
      ptrX: 0,
      ptrY: 0,
      clickX: 0,
      clickY: 0,
      clickAge: 1,
      tabA: [0, 0, 0, 0],
      tabB: [0, 0, 0, 0],
      tabBlend: 1,
      radii: null,
      lastWidth: 0,
      lastHeight: 0,
      dirty: true,
      cleanup: () => {
        el.removeEventListener("pointerenter", onEnter);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerleave", onLeave);
        el.removeEventListener("pointercancel", onLeave);
        el.removeEventListener("click", onClick);
        el.removeEventListener("scroll", onScroll);
      },
    };

    if (!this.slots.size) {
      this.motion?.addEventListener("change", this.refresh);
      this.colorScheme?.addEventListener("change", this.onColorSchemeChange);
      document.addEventListener("visibilitychange", this.refresh);
      this.refresh();
      canvas.hidden = !this.enabled;
    }
    this.slots.set(el, slot);
    if (mode === "morph") {
      this.syncMorphSlot(slot, true, false);
    }
    this.observer?.observe(el);
    this.slotSizes?.observe(canvas);
    this.wake();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.detach(el);
    };
  }

  detach(el: HTMLElement): void {
    const slot = this.slots.get(el);
    if (!slot) return;
    slot.refCount--;
    if (slot.refCount > 0) return;
    this.observer?.unobserve(el);
    this.slotSizes?.unobserve(slot.canvas);
    slot.cleanup();
    slot.canvas.remove();
    this.slots.delete(el);
    if (!this.slots.size) {
      this.motion?.removeEventListener("change", this.refresh);
      this.colorScheme?.removeEventListener("change", this.onColorSchemeChange);
      document.removeEventListener("visibilitychange", this.refresh);
    }
  }

  private measureMorphTarget(slot: SlotRecord, activeEl: HTMLElement, immediate: boolean): boolean {
    const container = slot.el;
    const pr = this.enabled ? slot.canvas.getBoundingClientRect() : container.getBoundingClientRect();
    const br = activeEl.getBoundingClientRect();
    if (!pr.width || !br.width) return false;
    const next: [number, number, number, number] = [
      br.left - pr.left - (this.enabled ? 0 : container.clientLeft) + br.width / 2,
      br.top - pr.top - (this.enabled ? 0 : container.clientTop) + br.height / 2,
      br.width / 2,
      br.height / 2,
    ];
    if (!this.enabled || immediate || slot.tabB[2] === 0 || this.prefersReducedMotion()) {
      slot.tabA = next;
      slot.tabB = next;
      slot.tabBlend = 1;
      return true;
    }
    if (next.every((value, i) => value === slot.tabB[i])) return false;
    // Match the midpoint of the shader's two moving lobes on interruption.
    const t = slot.tabBlend;
    const center = (t ** 1.5 + 1 - (1 - t) ** 1.5) / 2;
    const [x, y, w, h] = slot.tabA;
    slot.tabA = [
      x + (slot.tabB[0] - x) * center,
      y + (slot.tabB[1] - y) * center,
      w + (slot.tabB[2] - w) * t,
      h + (slot.tabB[3] - h) * t,
    ];
    slot.tabB = next;
    slot.tabBlend = 0.001;
    return true;
  }

  private syncMorphSlot(slot: SlotRecord, immediate: boolean, wake = true): void {
    const active = slot.el.querySelector<HTMLElement>(
      '[aria-checked="true"], [data-state="checked"], [aria-selected="true"], [data-state="active"], [data-checked]',
    );
    if (!active) return;
    if (this.measureMorphTarget(slot, active, immediate)) {
      slot.dirty = true;
      if (wake) this.wake();
    }
  }

  moveMorph(container: HTMLElement, activeEl: HTMLElement | null, immediate = false): void {
    const slot = this.slots.get(container);
    if (!slot || slot.mode !== "morph" || !activeEl) return;
    if (!this.measureMorphTarget(slot, activeEl, immediate)) return;
    slot.dirty = true;
    this.wake();
  }

  /** Updates Fluent Reveal proximity lighting across nearby visible slots from a shared global pointer. */
  updateGlobalPointer(clientX: number, clientY: number): void {
    if (!this.enabled) return;
    const radius = 190;
    let woke = false;
    this.slots.forEach((s) => {
      if (!s.visible || s.mode === "morph") return;
      if (isElementDisabled(s.el)) {
        if (s.targetProx > 0 || s.prox > 0 || s.targetHover > 0 || s.hover > 0) {
          s.targetProx = 0;
          s.targetHover = 0;
          s.dirty = true;
          woke = true;
        }
        return;
      }
      const rect = s.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dx = Math.max(0, rect.left - clientX, clientX - rect.right);
      const dy = Math.max(0, rect.top - clientY, clientY - rect.bottom);
      const dist = Math.hypot(dx, dy);
      if (dist < radius) {
        s.targetProx = 1 - dist / radius;
        s.ptrX = clientX - rect.left;
        s.ptrY = clientY - rect.top;
        s.dirty = true;
        woke = true;
      } else if (s.targetProx > 0 || s.prox > 0) {
        s.targetProx = 0;
        s.dirty = true;
        woke = true;
      }
    });
    if (woke) this.wake();
  }

  clearGlobalPointer(): void {
    let woke = false;
    this.slots.forEach((s) => {
      if (s.targetProx > 0 || s.prox > 0) {
        s.targetProx = 0;
        s.dirty = true;
        woke = true;
      }
    });
    if (woke) this.wake();
  }

  private prefersReducedMotion(): boolean {
    return this.motion?.matches ?? false;
  }

  private wake(): void {
    if (!this.gl || !this.enabled || document.hidden || this.raf !== null) return;
    this.lastFrameTime = Number(document.timeline.currentTime ?? performance.now());
    this.raf = requestAnimationFrame((t) => this.tick(t));
  }

  private emitTelemetry(fps: number, activeSlots: number): void {
    const payload: OpticsTelemetry = {
      enabled: this.enabled,
      fps,
      activeSlots,
      totalFrames: this.totalFrames,
    };
    this.listeners.forEach((fn) => fn(payload));
  }

  private tick(now: number): void {
    this.raf = null;
    const gl = this.gl;
    if (!gl || !this.offscreen || !this.enabled || this.contextLost || gl.isContextLost?.()) return;

    const dt = frameSeconds(this.lastFrameTime, now);
    this.lastFrameTime = now;
    const deviceScale = Math.min(window.devicePixelRatio || 1, 2);
    let activeCount = 0;

    // Pass 1 (Measure): advance animation state and batch all DOM reads before any DOM writes.
    const clears: SlotRecord[] = [];
    const draws: Array<{
      slot: SlotRecord;
      width: number;
      height: number;
      scrollLeft: number;
      scrollTop: number;
      radii: [number, number, number, number];
      neutralTint: boolean;
    }> = [];

    this.slots.forEach((s) => {
      if (!s.visible) return;
      if (isElementDisabled(s.el)) {
        if (s.hover !== 0 || s.prox !== 0 || s.clickAge < 1 || s.dirty) {
          s.hover = 0;
          s.targetHover = 0;
          s.prox = 0;
          s.targetProx = 0;
          s.clickAge = 1;
          s.dirty = false;
          clears.push(s);
        }
        return;
      }
      let moving = false;

      if (Math.abs(s.hover - s.targetHover) > 0.004) {
        const rate = s.targetHover > s.hover ? 18 : 7.5;
        s.hover += (s.targetHover - s.hover) * Math.min(1, dt * rate);
        moving = true;
        s.dirty = true;
      } else if (s.hover !== s.targetHover) {
        s.hover = s.targetHover;
        s.dirty = true;
      }

      if (Math.abs(s.prox - s.targetProx) > 0.004) {
        const rate = s.targetProx > s.prox ? 20 : 8;
        s.prox += (s.targetProx - s.prox) * Math.min(1, dt * rate);
        moving = true;
        s.dirty = true;
      } else if (s.prox !== s.targetProx) {
        s.prox = s.targetProx;
        s.dirty = true;
      }

      if (s.clickAge < 1) {
        s.clickAge = Math.min(1, s.clickAge + dt * 2.2);
        moving ||= s.clickAge < 1;
        s.dirty = true;
      }

      if (s.tabBlend < 1) {
        s.tabBlend = Math.min(1, s.tabBlend + dt * 4.5);
        moving ||= s.tabBlend < 1;
        s.dirty = true;
      }

      if (!s.dirty && !moving) return;

      if (s.mode === "morph" && s.tabB[2] === 0) {
        this.syncMorphSlot(s, true, false);
      }

      const rect = s.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      s.dirty = false;
      s.lastWidth = rect.width;
      s.lastHeight = rect.height;
      if (moving) activeCount++;

      const radii = (s.radii ??= this.resolveRadii(s, rect.width, rect.height));
      draws.push({
        slot: s,
        width: rect.width,
        height: rect.height,
        scrollLeft: s.el.scrollLeft,
        scrollTop: s.el.scrollTop,
        radii,
        neutralTint: s.el.matches('[data-variant="danger"], [data-variant="warning"]'),
      });
    });

    // Pass 2 (Write + Draw): mutate canvas dimensions/transforms and paint via WebGL2.
    for (const s of clears) {
      s.ctx.clearRect(0, 0, s.canvas.width, s.canvas.height);
    }

    for (const item of draws) {
      const { slot: s, width, height, scrollLeft, scrollTop, radii, neutralTint } = item;
      const dpr = Math.min(
        deviceScale,
        4096 / Math.max(width, height),
        Math.sqrt(maxSlotPixels / (width * height)),
      );
      const roundedArea = Math.round(width * dpr) * Math.round(height * dpr);
      const round = roundedArea > maxSlotPixels ? Math.floor : Math.round;
      const w = Math.max(1, round(width * dpr));
      const h = Math.max(1, round(height * dpr));
      if (this.offscreen.width !== w || this.offscreen.height !== h) {
        this.offscreen.width = w;
        this.offscreen.height = h;
      }
      if (s.canvas.width !== w || s.canvas.height !== h) {
        s.canvas.width = w;
        s.canvas.height = h;
      }

      if (scrollLeft || scrollTop) {
        s.canvas.style.transform = `translate3d(${scrollLeft}px, ${scrollTop}px, 0)`;
      } else if (s.canvas.style.transform) {
        s.canvas.style.transform = "";
      }

      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(this.u.uSize ?? null, width, height);
      gl.uniform4f(this.u.uRads ?? null, radii[0], radii[1], radii[2], radii[3]);
      gl.uniform1i(this.u.uKind ?? null, s.kind);
      gl.uniform4f(this.u.uTabA ?? null, s.tabA[0], s.tabA[1], s.tabA[2], s.tabA[3]);
      gl.uniform4f(this.u.uTabB ?? null, s.tabB[0], s.tabB[1], s.tabB[2], s.tabB[3]);
      gl.uniform1f(this.u.uTabBlend ?? null, s.tabBlend);
      gl.uniform2f(this.u.uPtr ?? null, s.ptrX, s.ptrY);
      gl.uniform3f(this.u.uClick ?? null, s.clickX, s.clickY, s.clickAge);
      gl.uniform1f(this.u.uHover ?? null, s.hover);
      gl.uniform1f(this.u.uProx ?? null, s.prox);
      gl.uniform1f(this.u.uIsDark ?? null, this.isDark);
      gl.uniform1f(this.u.uInteractive ?? null, s.mode === "interactive" ? 1 : 0);
      gl.uniform3f(this.u.uInk ?? null, this.ink[0], this.ink[1], this.ink[2]);
      gl.uniform3f(this.u.uAccent ?? null, this.accent[0], this.accent[1], this.accent[2]);
      const tint = neutralTint ? this.ink : this.illumination;
      gl.uniform3f(this.u.uIllumination ?? null, ...tint);
      gl.uniform3f(
        this.u.uSurfaceRaised ?? null,
        this.surfaceRaised[0],
        this.surfaceRaised[1],
        this.surfaceRaised[2],
      );
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      s.ctx.clearRect(0, 0, w, h);
      s.ctx.drawImage(this.offscreen, 0, 0);
      this.totalFrames++;
    }

    if (activeCount > 0) {
      this.emitTelemetry(Math.round(1 / Math.max(dt, 0.001)), activeCount);
      this.raf = requestAnimationFrame((t) => this.tick(t));
    } else {
      this.emitTelemetry(0, 0);
    }
  }
}

let sharedEngine: OpticsEngine | null = null;

const embedded = new WeakMap<ShadowRoot, OpticsEngine>();

export function getOpticsEngine(node?: Node): OpticsEngine {
  const root = node?.getRootNode();
  if (typeof ShadowRoot !== "undefined" && root instanceof ShadowRoot) {
    let engine = embedded.get(root);
    if (!engine) {
      engine = new OpticsEngine(root.host);
      embedded.set(root, engine);
    }
    return engine;
  }
  if (!sharedEngine) {
    sharedEngine = new OpticsEngine();
  }
  return sharedEngine;
}

const activeRoots = new WeakMap<ParentNode, { refCount: number; teardown: () => void }>();

/**
 * Automatically wires Studio Specular optics by component class from the canonical
 * manifest (`manifest.ts`), with lazy pointer-delegated attachment for framework islands.
 */
export function enableOptics(root: ParentNode = document): () => void {
  if (typeof document === "undefined" || typeof window === "undefined") return () => {};
  const existingRoot = activeRoots.get(root);
  if (existingRoot) {
    existingRoot.refCount++;
    let released = false;
    return () => {
      if (released) return;
      released = true;
      existingRoot.refCount--;
      if (existingRoot.refCount <= 0) {
        activeRoots.delete(root);
        existingRoot.teardown();
      }
    };
  }

  const engine = getOpticsEngine(root);
  const slotCleanups = new Map<HTMLElement, () => void>();
  const morphCleanups = new Map<HTMLElement, () => void>();

  const attachOwned = (el: HTMLElement, mode: OpticsMode) => {
    if (slotCleanups.has(el)) return;
    slotCleanups.set(el, engine.attach(el, mode));
  };

  const releaseOwned = (el: HTMLElement) => {
    const cleanup = slotCleanups.get(el);
    if (!cleanup) return;
    slotCleanups.delete(el);
    cleanup();
  };

  const barSelector = [
    ".ut-nav > .ut-nav-group > .ut-nav-heading",
    ".ut-nav > .ut-nav-details > .ut-nav-summary",
    ".ut-page-header",
    ".ut-scroll-header",
    ".ut-scroll-footer",
    ".ut-table[data-sticky-header] > thead",
    ".ut-table > thead > tr:first-child > :is(.ut-sticky-left, .ut-sticky-right)",
    ".ut-scroll-x > :is(.ut-sticky-left, .ut-sticky-right)",
  ].join(", ");
  const bars = new Map<HTMLElement, { frame: HTMLElement; property: string; inline: boolean }>();
  const navFrame = ".ut-scroll-y, .ut-sidebar-pane, .ut-drawer-content, :has(> .ut-scroll-body)";
  const sizes =
    typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver((entries) => {
          for (const entry of entries) {
            const bar = entry.target;
            if (!(bar instanceof HTMLElement)) continue;
            const binding = bars.get(bar);
            if (!binding) continue;
            const box = entry.borderBoxSize[0];
            const size = binding.inline
              ? (box?.inlineSize ?? bar.offsetWidth)
              : (box?.blockSize ?? bar.offsetHeight);
            binding.frame.style.setProperty(binding.property, `${size}px`);
          }
        });
  const releaseBar = (bar: HTMLElement) => {
    const binding = bars.get(bar);
    if (!binding) return;
    sizes?.unobserve(bar);
    binding.frame.style.removeProperty(binding.property);
    bars.delete(bar);
  };

  const wireNode = (node: ParentNode | Element) => {
    const collect = (selector: string): HTMLElement[] => {
      const list: HTMLElement[] = [];
      if (node instanceof HTMLElement && node.matches(selector)) {
        list.push(node);
      }
      if ("querySelectorAll" in node) {
        node.querySelectorAll<HTMLElement>(selector).forEach((el) => list.push(el));
      }
      return list;
    };

    for (const bar of collect(barSelector)) {
      if (!sizes || !bar.parentElement) continue;
      const inline = bar.matches(".ut-sticky-left, .ut-sticky-right");
      const frame = bar.matches("thead, th, td") ? bar.closest("table")?.parentElement : bar.parentElement;
      if (!frame) continue;
      const navLabel = bar.matches(".ut-nav-heading, .ut-nav-summary");
      let property = "--ut-header-size";
      if (navLabel) property = "--ut-nav-root-size";
      else if (inline) property = bar.matches(".ut-sticky-left") ? "--ut-start-size" : "--ut-end-size";
      else if (bar.matches(".ut-page-header")) property = "--ut-page-header-size";
      else if (bar.matches(".ut-scroll-footer")) property = "--ut-footer-size";
      bars.set(bar, { frame, property, inline });
      sizes.observe(bar, { box: "border-box" });
    }

    const isManagedIsland = (el: HTMLElement) => Boolean(el.closest("astro-island, [data-ut-defer-optics]"));

    for (const el of collect(`${AMBIENT_SELECTOR}, [data-ut-optics="ambient"]`)) {
      if (!isManagedIsland(el)) attachOwned(el, "ambient");
    }
    for (const el of collect(`${INTERACTIVE_SELECTOR}, [data-ut-optics="interactive"]`)) {
      if (!isManagedIsland(el)) attachOwned(el, "interactive");
    }
    for (const el of collect(`${MORPH_SELECTOR}, [data-ut-optics="morph"]`)) {
      if (isManagedIsland(el)) continue;
      attachOwned(el, "morph");
      if (!morphCleanups.has(el)) {
        const sync = (immediate: boolean) => {
          const active = el.querySelector<HTMLElement>(
            '[aria-checked="true"], [data-state="checked"], [aria-selected="true"], [data-state="active"], [data-checked]',
          );
          engine.moveMorph(el, active, immediate);
        };
        sync(true);
        const changes = new MutationObserver(() => sync(false));
        changes.observe(el, {
          subtree: true,
          attributeFilter: ["aria-checked", "aria-selected", "data-state", "data-checked"],
        });
        const resize = new ResizeObserver(() => sync(true));
        resize.observe(el);
        morphCleanups.set(el, () => {
          changes.disconnect();
          resize.disconnect();
        });
      }
    }
  };

  const unwireNode = (node: Node) => {
    if (!(node instanceof HTMLElement)) return;
    const targets: HTMLElement[] = [
      node,
      ...Array.from(
        node.querySelectorAll<HTMLElement>(
          `${AMBIENT_SELECTOR}, ${INTERACTIVE_SELECTOR}, ${MORPH_SELECTOR}, [data-ut-optics], ${barSelector}`,
        ),
      ),
    ];
    for (const el of targets) {
      releaseBar(el);
      releaseOwned(el);
      const cleanup = morphCleanups.get(el);
      if (cleanup) {
        cleanup();
        morphCleanups.delete(el);
      }
    }
  };

  wireNode(root);
  const stopFlip = enableFlip(root);

  const observeTarget = root instanceof Document ? (root.body ?? root.documentElement) : root;

  // Lazy pointer-delegated attachment for hydrated framework islands (React/Astro).
  // Zero DOM mutations before interaction -> zero SSR hydration mismatch, 100% optics coverage.
  const onDelegatedPointerOver = (e: Event) => {
    const pe = e as PointerEvent;
    if (pe.pointerType === "touch") return;
    const rawTarget = pe.target;
    if (!(rawTarget instanceof Element)) return;
    const interactiveEl = rawTarget.closest<HTMLElement>(INTERACTIVE_SELECTOR);
    if (interactiveEl && !isElementDisabled(interactiveEl)) {
      attachOwned(interactiveEl, "interactive");
      interactiveEl.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: pe.clientX,
          clientY: pe.clientY,
          pointerType: pe.pointerType,
        }),
      );
    }
    const ambientEl = rawTarget.closest<HTMLElement>(AMBIENT_SELECTOR);
    if (ambientEl && ambientEl !== interactiveEl) {
      attachOwned(ambientEl, "ambient");
      // Also attach sibling cards/KPIs in the same grid so Fluent Reveal illuminates neighbor edges immediately
      const parent = ambientEl.parentElement;
      if (parent && parent.children.length <= 16) {
        for (const sibling of Array.from(parent.children)) {
          if (sibling instanceof HTMLElement && sibling !== ambientEl && sibling.matches(AMBIENT_SELECTOR)) {
            attachOwned(sibling, "ambient");
          }
        }
      }
      ambientEl.dispatchEvent(
        new PointerEvent("pointermove", {
          clientX: pe.clientX,
          clientY: pe.clientY,
          pointerType: pe.pointerType,
        }),
      );
    }

    // Declarative fallback: allow any custom or user-authored component to opt in purely via
    // `data-ut-optics="ambient|interactive"` or CSS `--ut-optics-mode: ambient|interactive`.
    if (!interactiveEl) {
      let cur: Element | null = rawTarget;
      for (let depth = 0; depth < 6 && cur; depth++, cur = cur.parentElement) {
        if (!(cur instanceof HTMLElement)) continue;
        const declared = (
          cur.dataset.utOptics ?? getComputedStyle(cur).getPropertyValue("--ut-optics-mode")
        ).trim();
        if (declared === "interactive" && !isElementDisabled(cur)) {
          attachOwned(cur, "interactive");
          cur.dispatchEvent(
            new PointerEvent("pointermove", {
              clientX: pe.clientX,
              clientY: pe.clientY,
              pointerType: pe.pointerType,
            }),
          );
          break;
        }
        if (declared === "ambient" && !ambientEl) {
          attachOwned(cur, "ambient");
          cur.dispatchEvent(
            new PointerEvent("pointermove", {
              clientX: pe.clientX,
              clientY: pe.clientY,
              pointerType: pe.pointerType,
            }),
          );
          break;
        }
      }
    }
  };
  let activePlanarContainer: HTMLElement | null = null;
  let activeHorizonBtn: HTMLElement | null = null;
  const clearPlanar = () => {
    if (activePlanarContainer) {
      activePlanarContainer.style.setProperty("--ut-p-active", "0");
      activePlanarContainer = null;
    }
  };
  const clearHorizonBtn = () => {
    if (activeHorizonBtn) {
      activeHorizonBtn.style.removeProperty("--ut-px");
      activeHorizonBtn = null;
    }
  };
  let pendingPointer: number | null = null;
  const preference = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  const onGlobalPointerMove = (e: Event) => {
    const pe = e as PointerEvent;
    if (pe.pointerType === "touch" || preference?.matches || document.hidden) return;
    if (pendingPointer !== null) cancelAnimationFrame(pendingPointer);
    pendingPointer = requestAnimationFrame(() => {
      pendingPointer = null;
      updatePointer(pe);
    });
  };
  const updatePointer = (pe: PointerEvent) => {
    engine.updateGlobalPointer(pe.clientX, pe.clientY);

    // Continuous Light Plane tracking for flush menus & sidebar navigation
    const rawTarget = pe.target;
    const container =
      rawTarget instanceof Element && !rawTarget.closest(PROTECTED_HIGHLIGHT)
        ? rawTarget.closest<HTMLElement>(PLANAR_CONTAINER_SELECTOR)
        : null;
    if (container !== activePlanarContainer) {
      clearPlanar();
      activePlanarContainer = container;
    }
    if (container) {
      const rect = container.getBoundingClientRect();
      container.style.setProperty("--ut-px", `${(pe.clientX - rect.left).toFixed(1)}px`);
      container.style.setProperty("--ut-py", `${(pe.clientY - rect.top).toFixed(1)}px`);
      container.style.setProperty("--ut-p-active", "1");
    }

    // Top Horizon Thread tracking for flat-matte trigger controls
    const btn =
      rawTarget instanceof Element
        ? rawTarget.closest<HTMLElement>(
            '.ut-btn-group, .ut-btn, .ut-icon-btn, .ut-select-trigger, .ut-pagination-btn, [data-ut-optics="interactive"]',
          )
        : null;
    const eligibleBtn = btn && !isElementDisabled(btn) ? btn : null;
    if (eligibleBtn !== activeHorizonBtn) {
      clearHorizonBtn();
      activeHorizonBtn = eligibleBtn;
    }
    if (eligibleBtn) {
      const rect = eligibleBtn.getBoundingClientRect();
      const x = Math.max(0, Math.min(rect.width, pe.clientX - rect.left));
      eligibleBtn.style.setProperty("--ut-px", `${x.toFixed(1)}px`);
    }
  };
  const onNavToggle = (event: Event) => {
    const group = event.target;
    if (!(group instanceof HTMLDetailsElement) || !group.matches(".ut-nav-details")) return;
    const summary = group.querySelector<HTMLElement>(":scope > .ut-nav-summary");
    if (!summary || !bars.has(summary)) return;
    if (group.open) return;
    const frame = group.closest<HTMLElement>(navFrame);
    if (!frame || !summary.matches(":focus")) return;
    const style = getComputedStyle(summary);
    if (style.position !== "sticky") return;
    const top =
      frame.getBoundingClientRect().top +
      frame.clientTop +
      parseFloat(getComputedStyle(frame).paddingTop) +
      parseFloat(style.top);
    const delta = group.getBoundingClientRect().top - top;
    if (delta < 0) frame.scrollTop += delta;
  };
  const onGlobalPointerLeave = () => {
    if (pendingPointer !== null) cancelAnimationFrame(pendingPointer);
    pendingPointer = null;
    clearPlanar();
    clearHorizonBtn();
    engine.clearGlobalPointer();
  };
  const isShadow = typeof ShadowRoot !== "undefined" && root instanceof ShadowRoot;
  const events = isShadow ? root : window;
  preference?.addEventListener("change", onGlobalPointerLeave);
  document.addEventListener("visibilitychange", onGlobalPointerLeave);
  window.addEventListener("pointercancel", onGlobalPointerLeave);
  observeTarget?.addEventListener("toggle", onNavToggle, true);
  observeTarget?.addEventListener("pointerover", onDelegatedPointerOver, { passive: true, capture: true });
  events.addEventListener("pointermove", onGlobalPointerMove, { passive: true });
  window.addEventListener("blur", onGlobalPointerLeave);
  events.addEventListener("keydown", clearPlanar, true);
  document.addEventListener("pointerleave", onGlobalPointerLeave);

  const mo =
    typeof MutationObserver !== "undefined" && observeTarget instanceof Node
      ? new MutationObserver((mutations) => {
          for (const m of mutations) {
            m.addedNodes.forEach((n) => {
              if (n instanceof HTMLElement && root.contains(n)) wireNode(n);
            });
            m.removedNodes.forEach((n) => {
              if (!root.contains(n)) unwireNode(n);
            });
          }
        })
      : null;

  mo?.observe(observeTarget, { childList: true, subtree: true });

  const teardown = () => {
    stopFlip();
    if (isShadow) {
      for (const record of mo?.takeRecords() ?? []) record.removedNodes.forEach(unwireNode);
      root.childNodes.forEach(unwireNode);
    }
    preference?.removeEventListener("change", onGlobalPointerLeave);
    document.removeEventListener("visibilitychange", onGlobalPointerLeave);
    window.removeEventListener("pointercancel", onGlobalPointerLeave);
    onGlobalPointerLeave();
    observeTarget?.removeEventListener("toggle", onNavToggle, true);
    observeTarget?.removeEventListener("pointerover", onDelegatedPointerOver, true);
    events.removeEventListener("pointermove", onGlobalPointerMove);
    window.removeEventListener("blur", onGlobalPointerLeave);
    events.removeEventListener("keydown", clearPlanar, true);
    document.removeEventListener("pointerleave", onGlobalPointerLeave);
    mo?.disconnect();
    bars.forEach((_, bar) => releaseBar(bar));
    sizes?.disconnect();
    slotCleanups.forEach((fn) => fn());
    slotCleanups.clear();
    morphCleanups.forEach((fn) => fn());
    morphCleanups.clear();
  };

  const entry = { refCount: 1, teardown };
  activeRoots.set(root, entry);
  let released = false;
  return () => {
    if (released) return;
    released = true;
    entry.refCount--;
    if (entry.refCount <= 0) {
      activeRoots.delete(root);
      entry.teardown();
    }
  };
}
