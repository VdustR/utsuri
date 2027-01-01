import React, { useState } from "react";
import { Input, useRemovalHistory, Badge, Tag, Avatar, Button, Code, Icon, Kbd, Tooltip } from "utsuri";

const INITIAL_TAGS = ["React", "OKLCH", "WebGL2", "WCAG AA", "Portal"];

const TEAM = [
  { initials: "UT", name: "Utsuri Core", role: "Design System", status: "Active", tone: "success" as const },
  { initials: "VD", name: "Visual Ops", role: "Optics Shader", status: "Deploying", tone: "accent" as const },
  {
    initials: "QA",
    name: "A11y Audit",
    role: "CJK & Touch",
    status: "Needs Review",
    tone: "danger" as const,
  },
];

export function BadgeShowcase() {
  const history = useRemovalHistory();
  const undo = React.useRef<HTMLButtonElement>(null);
  const [tags, setTags] = useState<string[]>(INITIAL_TAGS);
  const [newTag, setNewTag] = useState("");

  const addTag = () => {
    const cleaned = newTag.trim();
    if (history.removed.has(cleaned)) {
      history.restore(cleaned);
      setNewTag("");
      return;
    }
    if (!cleaned || tags.includes(cleaned)) return;
    setTags((prev) => [...prev, cleaned]);
    setNewTag("");
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Semantic Badges, Tags &amp; Avatars</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            <code>Badge</code>, <code>Tag</code>, and <code>Avatar</code> primitives derived from OKLCH
            semantic tones.
          </p>
        </div>

        <div className="site-row">
          <Badge>Default</Badge>
          <Badge tone="accent">Accent</Badge>
          <Badge tone="success">WCAG &ge; 4.5:1</Badge>
          <Badge tone="danger">Breaking</Badge>
          <Tag>React</Tag>
          <Tag tone="accent">OKLCH</Tag>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">
            <code>Kbd</code>, Inline <code>Code</code> &amp; Avatar Presence
          </h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Press <Kbd>⌘</Kbd> + <Kbd>K</Kbd> to search or import <Code>utsuri/tokens</Code> on the server.
          </p>
        </div>

        <div className="site-row" style={{ gap: 14, alignItems: "center" }}>
          <Avatar status="online" tone="success">
            UT
          </Avatar>
          <Avatar status="away" tone="warning">
            VD
          </Avatar>
          <Avatar status="busy" tone="danger">
            QA
          </Avatar>
          <Avatar status="offline" size="sm">
            OP
          </Avatar>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Initials Avatars with Tooltip Context</h3>
        </div>

        <div className="site-row" style={{ gap: 10, alignItems: "center" }}>
          <div style={{ display: "inline-flex", alignItems: "center" }}>
            {["UT", "VD", "OP", "A1"].map((init, idx) => (
              <Avatar
                key={init}
                style={{
                  marginLeft: idx === 0 ? 0 : -8,
                  boxShadow: "0 0 0 2px var(--ut-surface)",
                }}
              >
                {init}
              </Avatar>
            ))}
          </div>
          <Tooltip aria-label="+4 maintainers" content="4 active maintainers on main">
            <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
              +4 maintainers
            </span>
          </Tooltip>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 480 }}>
        <div>
          <h3 className="ut-display site-example-title">Add &amp; Dismiss Metadata Tags</h3>
        </div>

        <div className="site-row" style={{ flexWrap: "wrap", gap: 6 }}>
          {tags
            .filter((tag) => !history.removed.has(tag))
            .map((tag) => (
              <span
                key={tag}
                className="ut-tag"
                data-tone="accent"
                style={{ display: "inline-flex", alignItems: "center", gap: 4 }}
              >
                {tag}
                <button
                  type="button"
                  className="ut-tag-remove"
                  aria-label={`Remove ${tag}`}
                  onClick={() => {
                    history.remove([tag]);
                    undo.current?.focus();
                  }}
                >
                  <Icon name="x" size="sm" />
                </button>
              </span>
            ))}
        </div>

        <div className="ut-toolbar">
          <Input
            style={{ flex: 1 }}
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onCommit={addTag}
            placeholder="Add tag (e.g. Radix, Bun)..."
            aria-label="New tag name"
          />
          <Button onClick={addTag}>Add Tag</Button>
          <button
            type="button"
            className="ut-btn"
            ref={undo}
            aria-disabled={!history.last.length}
            onClick={() => {
              if (history.last.length) history.undo();
            }}
          >
            Undo removal
          </button>
          <Button
            variant="ghost"
            onClick={() => {
              history.reset();
              setTags(INITIAL_TAGS);
            }}
          >
            Reset
          </Button>
        </div>
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 520 }}>
        <div>
          <h3 className="ut-display site-example-title">Avatar + Role Tag + Semantic Status Badge</h3>
        </div>

        <div
          style={{
            borderRadius: "var(--ut-radius-md)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-surface)",
            overflow: "hidden",
          }}
        >
          {TEAM.map((m, idx) => (
            <div
              key={m.initials}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 14px",
                borderTop: idx > 0 ? "1px solid var(--ut-border)" : undefined,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Avatar>{m.initials}</Avatar>
                <div>
                  <strong style={{ fontSize: "var(--ut-type-body)" }}>{m.name}</strong>
                  <div className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                    {m.role}
                  </div>
                </div>
              </div>
              <Badge tone={m.tone}>{m.status}</Badge>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
