import { useMemo, useState } from "react";
import { inspectContrast, type ContrastLevel, type ResolvedTheme } from "utsuri/tokens";

type Report = ReturnType<typeof inspectContrast>;

function download(report: Report) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `utsuri-contrast-${report.level}.json`;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ratioText(ratio: number) {
  return `${(Math.floor(ratio * 100) / 100).toFixed(2)}:1`;
}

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

export function AccessibilityInspector({ theme }: { theme: ResolvedTheme }) {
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
        <button type="button" onClick={() => download(report)}>
          Export report (JSON)
        </button>
      </div>
    </section>
  );
}
