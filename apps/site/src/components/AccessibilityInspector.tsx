import { useMemo, useState } from "react";
import {
  rgbToHex,
  type ThemeSource,
  inspectContrast,
  type ContrastLevel,
  type ResolvedTheme,
} from "utsuri/tokens";

import { download, ratioText } from "../lib/contrastReport";

type Report = ReturnType<typeof inspectContrast>;

function Sample({
  title,
  pair,
}: {
  title: string;
  pair: Pick<Report["rows"][number], "foreground" | "background" | "ratio">;
}) {
  return (
    <div className="inspection-sample">
      <strong>
        {title} · {ratioText(pair.ratio)}
      </strong>
      <span aria-hidden="true" style={{ backgroundColor: pair.background, color: pair.foreground }}>
        Aa 123
      </span>
      <div>
        Text {pair.foreground} · Fill {pair.background}
      </div>
    </div>
  );
}

const mappings = [
  ["background", "canvas"],
  ["foreground", "text"],
  ["link", "link"],
  ["accent", "accent"],
  ["red", "danger"],
  ["yellow", "warning"],
  ["green", "success"],
  ["blue", "info"],
  ["purple", "chart-4"],
  ["red", "danger-text"],
  ["green", "success-text"],
] as const;

function inspectPalette(source: ThemeSource, theme: ResolvedTheme) {
  return mappings.map(([key, role]) => {
    const input = rgbToHex(source.swatches[key]);
    const output = theme.cssVars[`--ut-${role}`]!;
    const ink = theme.cssVars[`--ut-on-${role}`];
    const reason =
      input !== output
        ? role === "chart-4"
          ? "Adjusted for chart contrast on the canvas."
          : "Adjusted for text contrast on surfaces."
        : ink
          ? `Kept the fill. Label uses ${ink} for contrast.`
          : "Kept the source color.";
    return { key, role, input, output, reason };
  });
}

export function AccessibilityInspector({ source, theme }: { source: ThemeSource; theme: ResolvedTheme }) {
  const palette = inspectPalette(source, theme);
  const kept = palette.filter((row) => row.input === row.output).length;
  const [level, setLevel] = useState<ContrastLevel>("AAA");
  const [all, setAll] = useState(false);
  const report = useMemo(() => inspectContrast(theme, level), [theme, level]);
  const issues = report.rows.filter((row) => row.suggestion);
  const rows = all ? report.rows : issues;
  return (
    <section className="inspection" aria-labelledby="inspection-title">
      <div className="inspection-line">
        <div>
          <h3 id="inspection-title">Accessibility Inspector</h3>
          <p>
            {theme.name} · {theme.polarity}
          </p>
        </div>
        <fieldset>
          <legend>Contrast target</legend>
          {(["AA", "AAA"] as const).map((option) => (
            <label key={option}>
              <input
                type="radio"
                name="contrast-target"
                checked={option === level}
                onChange={() => setLevel(option)}
              />
              {option}
            </label>
          ))}
        </fieldset>
      </div>
      <p>
        WCAG 2.2 {report.criterion} · Normal text needs {report.minimum}:1 on solid colors. Check overlays,
        images and rendered states separately.
      </p>
      <div className="inspection-line">
        <strong role="status">
          {issues.length} of {report.rows.length} pairs below {level}
        </strong>
        <label>
          <input type="checkbox" checked={all} onChange={(event) => setAll(event.target.checked)} />
          Show passing pairs
        </label>
      </div>
      <details>
        <summary>
          <span
            className="inspection-chip"
            aria-hidden="true"
            style={{ backgroundColor: theme.cssVars["--ut-accent"], color: theme.cssVars["--ut-on-accent"] }}
          >
            Aa
          </span>
          <span>Theme fidelity</span>
          <span className="inspection-result">
            {kept} of {palette.length} roles unchanged
          </span>
        </summary>
        <div className="inspection-body">
          <p>
            Compare the current swatches with the colors used by components. Changing the contrast target only
            filters the report.
          </p>
          {source.iterm && (
            <p>
              {Object.keys(source.iterm.colors).length} imported colors ·{" "}
              {source.iterm.colorSpaces.join(", ")}. The preview uses opaque sRGB values. Export keeps the
              original file except for edited colors.
            </p>
          )}
          {palette.map(({ key, role, input, output, reason }) => (
            <div className="inspection-mapping" key={role}>
              <strong>
                {key} → --ut-{role}
              </strong>
              <div>
                <span style={{ backgroundColor: input }} aria-hidden="true" />
                {input} → <span style={{ backgroundColor: output }} aria-hidden="true" />
                {output}
              </div>
              <p>{reason}</p>
            </div>
          ))}
        </div>
      </details>
      {rows.map((row) => (
        <details key={row.label}>
          <summary>
            <span
              className="inspection-chip"
              aria-hidden="true"
              style={{ color: row.foreground, backgroundColor: row.background }}
            >
              Aa
            </span>
            <span>{row.label}</span>
            <span className="inspection-result">
              {row.suggestion ? "Review" : "Pass"} · {ratioText(row.ratio)}
            </span>
          </summary>
          <div className="inspection-body">
            <p>
              --ut-{row.ink} on --ut-{row.fill}
            </p>
            {row.suggestion && (
              <p>
                {row.suggestion.background === row.background
                  ? "Adjust text only."
                  : "Text alone cannot reach this target. Adjust the fill too."}
              </p>
            )}
            <div className="inspection-samples">
              <Sample title="Current" pair={row} />
              {row.suggestion && <Sample title="Suggested" pair={row.suggestion} />}
            </div>
          </div>
        </details>
      ))}
      <div className="inspection-line">
        <p>Expand a pair to preview it. Suggestions are independent and never change your palette.</p>
        <button type="button" onClick={() => download({ ...report, palette })}>
          Export report (JSON)
        </button>
      </div>
    </section>
  );
}
