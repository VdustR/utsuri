import React, { useEffect, useState } from "react";
import { CopyButton } from "utsuri";
import { highlightCodeHtml } from "../lib/shiki";

export interface CodeBlockProps {
  code: string;
  lang?: string;
  filename?: string;
  compact?: boolean;
}

export function CodeBlock({ code, lang = "typescript", filename, compact = false }: CodeBlockProps) {
  const [html, setHtml] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    highlightCodeHtml(code, lang)
      .then((rendered) => {
        if (!cancelled) setHtml(rendered);
      })
      .catch(() => {
        // Fallback to plain code element if highlighting fails
      });
    return () => {
      cancelled = true;
    };
  }, [code, lang]);

  return (
    <div
      style={{
        borderRadius: "var(--ut-radius-sm)",
        border: "1px solid var(--ut-border)",
        background: "var(--ut-surface-sunken)",
        overflow: "hidden",
      }}
    >
      {!compact && (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "6px 10px",
            borderBottom: "1px solid var(--ut-border)",
            fontSize: "var(--ut-type-caption)",
          }}
          className="ut-mono ut-muted"
        >
          <span style={{ overflowWrap: "anywhere" }}>{filename ? `${filename} · ${lang}` : lang}</span>
          <CopyButton label="Copy code" value={code} />
        </div>
      )}

      {html ? (
        <div
          className="ut-code-body ut-mono"
          style={{
            padding: compact ? "8px 10px" : "12px 14px",
            overflowX: "auto",
            fontSize: "var(--ut-type-caption)",
            lineHeight: 1.55,
          }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ) : (
        <pre
          className="ut-code-body"
          style={{
            margin: 0,
            padding: compact ? "8px 10px" : "12px 14px",
            overflowX: "auto",
            fontSize: "var(--ut-type-caption)",
            lineHeight: 1.55,
          }}
        >
          <code className="ut-mono">{code}</code>
        </pre>
      )}
    </div>
  );
}
