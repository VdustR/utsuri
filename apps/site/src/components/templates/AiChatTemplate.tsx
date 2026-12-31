import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  SearchInput,
  ComposerInput,
  AlertDialog,
  useScrollContinuity,
  useScopedState,
  CopyButton,
  Button,
  Icon,
  Popover,
  Progress,
  RollingNumber,
  Select,
  SidebarShell,
  Toggle,
  Slider,
  Swap,
  Switch,
  useSidebar,
} from "utsuri";
import { CodeBlock } from "../CodeBlock";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  thinking?: { duration: string; steps: string[] };
  toolCall?: { name: string; target: string; status: "done" | "running" };
  code?: { lang: string; filename: string; body: string };
  citations?: string[];
  attachments?: string[];
  meta?: string;
  feedback?: "up" | "down";
}

interface Thread {
  id: string;
  group: "Today" | "Yesterday";
  title: string;
  updated: string;
  messages: ChatMessage[];
}

const STARTER_PROMPTS = [
  {
    title: "OKLCH Contrast Solver",
    desc: "Compare perceptual lightness against HSL for Gruvbox & Everforest.",
    prompt: "Why does Utsuri derive neutral steps in OKLCH instead of HSL?",
  },
  {
    title: "Portal Z-Index Audit",
    desc: "Explain how Utsuri prevents Select-inside-Dialog clipping bugs.",
    prompt: "Explain Portal z-index and the 5 semantic tokens.",
  },
  {
    title: "0-FPS WebGL2 Optics",
    desc: "How the single shared canvas sleeps at zero GPU draw when idle.",
    prompt: "How does Utsuri's 0-FPS WebGL2 idle sleep work?",
  },
  {
    title: "Safe Triangle Submenus",
    desc: "Walk through the diagonal pointer corridor geometry.",
    prompt: "How does the Safe Triangle submenu corridor avoid accidental closes?",
  },
] as const;

const INITIAL_THREADS: [Thread, ...Thread[]] = [
  {
    id: "oklch-math",
    group: "Today",
    title: "OKLCH Contrast Solver Math",
    updated: "2m ago",
    messages: [
      {
        id: "m1",
        role: "user",
        content:
          "Why does Utsuri derive neutral steps in OKLCH instead of HSL when importing an .itermcolors file?",
        attachments: ["everforest-light.itermcolors"],
      },
      {
        id: "m2",
        role: "assistant",
        thinking: {
          duration: "1.4s",
          steps: [
            "Checking packages/utsuri/src/tokens/oklch.ts for neutral ramp generation.",
            "Comparing HSL lightness distortion on warm yellow (#fabd2f) vs cool blue (#458588).",
            "Verifying WCAG 2.1 relative luminance >= 4.5:1 solver loop.",
          ],
        },
        toolCall: { name: "read_file", target: "packages/utsuri/src/tokens/oklch.ts", status: "done" },
        content:
          "HSL treats saturated yellow (`#fabd2f`) and deep blue (`#458588`) as the exact same lightness (`L = 50%`), even though human eyes perceive yellow as nearly 3× brighter. That breaks contrast whenever you swap terminal themes.\n\nBy working in **OKLCH**, Utsuri preserves the subtle hue cast of Everforest's warm parchment or Gruvbox's toasted charcoal across all 12 neutral steps while mathematically solving text luminance to guarantee **WCAG ≥ 4.5:1**.",
        code: {
          lang: "typescript",
          filename: "theme-derive.ts",
          body: `import { deriveThemeFromIterm } from "utsuri/tokens";

const tokens = deriveThemeFromIterm(itermXml, {
  minContrast: 4.5,
  preserveColorCast: true,
});`,
        },
        citations: ["packages/utsuri/src/tokens/oklch.ts", "packages/utsuri/src/css/tokens.css"],
        meta: "utsuri-reasoner-v2 · 148 tok/s · 412 tokens",
      },
    ],
  },
  {
    id: "safe-triangle",
    group: "Today",
    title: "Safe Triangle Submenu Corridor",
    updated: "18m ago",
    messages: [
      {
        id: "m3",
        role: "user",
        content: "How does Utsuri prevent nested submenus from slamming shut when moving diagonally?",
      },
      {
        id: "m4",
        role: "assistant",
        thinking: {
          duration: "0.9s",
          steps: [
            "Inspecting packages/utsuri/src/optics/safe-triangle.ts cross-product sign check.",
            "Confirming 260ms dwell grace window when pointer slows down.",
          ],
        },
        toolCall: {
          name: "read_file",
          target: "packages/utsuri/src/optics/safe-triangle.ts",
          status: "done",
        },
        content:
          "Whenever a submenu opens, `packages/utsuri/src/optics` computes a geometric **Safe Triangle** from the cursor's anchor point to the submenu's top-right and bottom-right corners. As long as pointer motion stays inside that corridor, hover intent remains locked on the parent item — zero accidental closes.",
        citations: ["packages/utsuri/src/optics/safe-triangle.ts"],
        meta: "utsuri-reasoner-v2 · 164 tok/s · 218 tokens",
      },
    ],
  },
  {
    id: "z-index-layer",
    group: "Yesterday",
    title: "Portal vs z-index: 99999",
    updated: "Yesterday",
    messages: [
      {
        id: "m5",
        role: "user",
        content: "Why does Utsuri only define 5 z-index tokens instead of a Tailwind-style scale?",
      },
      {
        id: "m6",
        role: "assistant",
        content:
          "Base UI renders Utsuri overlays through portals. Document chrome only needs 5 semantic layers (`sticky: 20`, `overlay: 40`, `modal: 60`, `toast: 80`, `tooltip: 90`), and every component root sets `isolation: isolate` so local stacking contexts never leak.",
        citations: ["packages/utsuri/src/css/tokens.css"],
        meta: "utsuri-fast-mini · 210 tok/s · 184 tokens",
      },
    ],
  },
];

function renderInlineMarkdown(text: string): React.ReactNode {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith("**") && tok.endsWith("**")) {
      return <strong key={i}>{tok.slice(2, -2)}</strong>;
    }
    if (tok.startsWith("`") && tok.endsWith("`")) {
      return (
        <code
          key={i}
          className="ut-mono"
          style={{
            padding: "1px 5px",
            borderRadius: 4,
            background: "var(--ut-surface-sunken)",
            border: "1px solid var(--ut-border)",
            fontSize: "max(var(--ut-type-caption), 0.84em)",
          }}
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return tok;
  });
}

function buildAssistantReply(
  prompt: string,
  model: string,
  thinkingEnabled: boolean,
  citeSources: boolean,
): Omit<ChatMessage, "id"> {
  const lower = prompt.toLowerCase();
  const baseThinking = thinkingEnabled
    ? {
        duration: "1.1s",
        steps: [
          `Parsing query intent for "${prompt.slice(0, 48)}"`,
          "Cross-checking Utsuri architecture invariants.",
          "Formatting concise explanation with runnable snippet.",
        ],
      }
    : undefined;

  if (lower.includes("z-index") || lower.includes("top-layer") || lower.includes("radix")) {
    return {
      role: "assistant",
      thinking: baseThinking,
      toolCall: { name: "search_tokens", target: "--ut-z-*", status: "done" },
      content:
        "Utsuri eliminates `z-index: 99999` arms races in two steps:\n\n1. **Portals**: Base UI places overlays outside the triggering control.\n2. **5 Semantic Chrome Tokens**: Only `sticky (20)`, `overlay (40)`, `modal (60)`, `toast (80)`, and `tooltip (90)` exist, paired with `isolation: isolate` on component boundaries.",
      code: {
        lang: "css",
        filename: "tokens.css",
        body: `:root {
  --ut-z-sticky: 20;
  --ut-z-overlay: 40;
  --ut-z-modal: 60;
  --ut-z-toast: 80;
  --ut-z-tooltip: 90;
}`,
      },
      citations: citeSources
        ? ["packages/utsuri/src/css/tokens.css", "apps/site/src/pages/why-utsuri.astro"]
        : undefined,
      meta: `${model} · 172 tok/s · 295 tokens`,
    };
  }

  if (
    lower.includes("webgl") ||
    lower.includes("0-fps") ||
    lower.includes("optics") ||
    lower.includes("gpu")
  ) {
    return {
      role: "assistant",
      thinking: baseThinking,
      toolCall: { name: "inspect_shader", target: "packages/utsuri/src/optics/engine.ts", status: "done" },
      content:
        "Instead of attaching a separate WebGL context per button, Utsuri mounts **one shared full-viewport WebGL2 canvas** (`pointer-events: none`) that tracks active slots via `getBoundingClientRect()`.\n\nWhen all hover speculars, caustic clicks, and morph springs settle below epsilon (`< 0.001`), the engine cancels `requestAnimationFrame` completely — dropping GPU draw to **0 FPS** until the next pointer or keyboard interaction.",
      code: {
        lang: "typescript",
        filename: "optics-sleep.ts",
        body: `if (allSlotsAtRest(this.slots)) {
  cancelAnimationFrame(this.rafId);
  this.rafId = null; // Strict 0-FPS idle sleep
}`,
      },
      citations: citeSources ? ["packages/utsuri/src/optics/engine.ts"] : undefined,
      meta: `${model} · 158 tok/s · 264 tokens`,
    };
  }

  return {
    role: "assistant",
    thinking: baseThinking,
    toolCall: {
      name: "query_utsuri_docs",
      target: "packages/utsuri/src/tokens + packages/utsuri/src/css",
      status: "done",
    },
    content: `Here is how Utsuri handles **${prompt.trim()}**:\n\nEvery surface derives from your active \`.itermcolors\` palette in OKLCH space, keeping text contrast at **WCAG ≥ 4.5:1** while preserving the warm/cool paper cast of the theme. Try switching between **Everforest**, **Gruvbox**, or **Kanagawa** in the top-right palette drawer — this entire transcript, code block, and composer re-themes with zero layout shift.`,
    code: {
      lang: "tsx",
      filename: "usage.tsx",
      body: `import { Button, Fieldset } from "utsuri";

export function ActionBar({ locked }: { locked: boolean }) {
  return (
    <Fieldset disabled={locked}>
      <Button variant="primary">Publish</Button>
      <Button disabled={false}>Unlock</Button>
    </Fieldset>
  );
}`,
    },
    citations: citeSources
      ? ["packages/utsuri/src/tokens/oklch.ts", "packages/utsuri/src/index.tsx"]
      : undefined,
    meta: `${model} · 162 tok/s · 248 tokens`,
  };
}

const EFFORT_LEVELS = [
  { level: 0, label: "Low" },
  { level: 1, label: "Med" },
  { level: 2, label: "High" },
  { level: 3, label: "Max" },
] as const;

const sendLabels = { send: "Send", stop: "Stop" };
const workspaceLabels = { local: "Local · main", worktree: "Worktree · isolated" };
const approvalLabels = { ask: "Ask on writes", "auto-safe": "Auto (Safe)" };
const workspaces = ["local", "worktree"] as const;
type WorkspaceTarget = (typeof workspaces)[number];
const composerKey = (id: string, workspace: WorkspaceTarget) => JSON.stringify([id, workspace]);

function AiSidebarHeaderTrigger() {
  const { isCompact, open, toggle } = useSidebar();
  if (!isCompact && open) return null;
  return (
    <button
      type="button"
      className="ut-icon-btn"
      data-variant="ghost"
      data-size="sm"
      aria-label={isCompact ? "Open sessions drawer" : "Open sidebar"}
      onClick={toggle}
    >
      <Icon name="sidebar-simple" size="sm" />
    </button>
  );
}

interface AiSidebarContentProps {
  threadQuery: string;
  onThreadQueryChange: (v: string) => void;
  filteredThreads: Thread[];
  activeThreadId: string;
  onCreateNewChat: () => void;
  onSelectThread: (id: string) => void;
  onDeleteThread: (id: string) => void;
}

function AiSidebarContent({
  threadQuery,
  onThreadQueryChange,
  filteredThreads,
  activeThreadId,
  onCreateNewChat,
  onSelectThread,
  onDeleteThread,
}: AiSidebarContentProps) {
  const { isCompact, setOpen, closeMobile } = useSidebar();
  const [deleting, setDeleting] = useState<Thread | null>(null);
  const destination = useRef<HTMLElement | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const groups: ("Today" | "Yesterday")[] = ["Today", "Yesterday"];

  return (
    <>
      <div className="ut-scroll-header">
        <div
          style={{
            padding: isCompact ? "0 0 8px" : "12px 12px 8px",
            display: "flex",
            alignItems: "center",
            gap: 6,
          }}
        >
          <Button
            variant="primary"
            onClick={() => {
              onCreateNewChat();
              closeMobile();
            }}
            style={{ flex: 1, justifyContent: "flex-start" }}
          >
            <Icon name="plus" size="sm" /> New Chat
          </Button>
          {!isCompact && (
            <button
              type="button"
              className="ut-icon-btn"
              data-variant="ghost"
              aria-label="Collapse sidebar"
              onClick={() => setOpen(false)}
            >
              <Icon name="sidebar-simple" size="sm" />
            </button>
          )}
        </div>

        <div style={{ padding: isCompact ? "0 0 10px" : "0 12px 10px" }}>
          <div className="ut-input-group">
            <span className="ut-input-adornment" aria-hidden="true">
              <Icon name="magnifying-glass" size="sm" />
            </span>
            <SearchInput
              type="text"
              ref={search}
              value={threadQuery}
              onValueChange={onThreadQueryChange}
              placeholder="Search chats..."
              aria-label="Search conversation history"
              style={{ fontSize: "var(--ut-type-label)" }}
            />
          </div>
        </div>
      </div>

      <nav
        className="ut-nav"
        aria-label="Conversation sessions"
        style={{ paddingBottom: 12, paddingInline: isCompact ? undefined : 8 }}
      >
        {groups.map((grp) => {
          const list = filteredThreads.filter((t) => t.group === grp);
          if (list.length === 0) return null;
          return (
            <div key={grp} className="ut-nav-group">
              <span className="ut-nav-heading">{grp}</span>
              {list.map((t) => {
                const active = t.id === activeThreadId;
                return (
                  <div
                    key={t.id}
                    className="ut-nav-link"
                    aria-current={active ? "page" : undefined}
                    style={{ padding: "5px 6px 5px 10px", gap: 4 }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectThread(t.id);
                        closeMobile();
                      }}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        textAlign: "left",
                        padding: "2px 2px",
                        border: 0,
                        background: "transparent",
                        color: "inherit",
                        font: "inherit",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        gap: 1,
                      }}
                    >
                      <span
                        style={{
                          fontSize: "var(--ut-type-label)",
                          fontWeight: active ? 600 : 500,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {t.title}
                      </span>
                      <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                        {t.messages.length} msgs · {t.updated}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="ut-icon-btn"
                      data-variant="ghost"
                      data-size="sm"
                      aria-label={`Delete ${t.title}`}
                      onClick={(event) => {
                        destination.current = event.currentTarget;
                        setDeleting(t);
                      }}
                    >
                      <Icon name="trash" size="sm" />
                    </button>
                  </div>
                );
              })}
            </div>
          );
        })}
      </nav>
      <AlertDialog
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={`Delete “${deleting?.title ?? "conversation"}”?`}
        description="This permanently removes the messages, unsent drafts and attachments in both workspaces."
        finalFocus={destination}
        confirmVariant="danger"
        confirmLabel="Delete conversation"
        onConfirm={() => {
          if (!deleting || !filteredThreads.some((thread) => thread.id === deleting.id)) return;
          destination.current = search.current;
          onDeleteThread(deleting.id);
        }}
      />

      <div
        className="ut-scroll-footer"
        style={{
          padding: isCompact ? "10px 0 0" : "10px 12px",
          display: "flex",
          alignItems: "center",
          gap: 10,
        }}
      >
        <span className="ut-avatar" data-size="sm" data-tone="accent" data-shape="circle">
          VD
          <span className="ut-avatar-status" data-status="online" />
        </span>
        <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          <strong style={{ fontSize: "var(--ut-type-caption)" }}>VdustR</strong>
          <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
            Utsuri AI Workspace
          </span>
        </div>
      </div>
    </>
  );
}

export function AiChatTemplate() {
  const [threads, setThreads] = useState<Thread[]>(INITIAL_THREADS);
  const [activeId, setActiveId] = useState<string>(INITIAL_THREADS[0].id);
  const [threadQuery, setThreadQuery] = useState("");
  const [model, setModel] = useState("utsuri-reasoner-v2");
  const [temperature, setTemperature] = useState(35);
  const [effort, setEffort] = useState(2);
  const [workspaceTarget, setWorkspaceTarget, forgetTarget] = useScopedState<WorkspaceTarget>(
    activeId,
    "local",
  );
  const [approvalMode, setApprovalMode] = useState<"ask" | "auto-safe">("ask");
  const [contextTokensK, setContextTokensK] = useState(12.4);
  const [citeSources, setCiteSources] = useState(true);
  const [webSearch, setWebSearch] = useState(false);
  const composer = composerKey(activeId, workspaceTarget);
  const [attachments, setAttachments, forgetAttachments] = useScopedState<string[]>(composer, []);
  const [draft, setDraft, forgetDraft] = useScopedState(composer, "");
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [desktopPlaceholder, setDesktopPlaceholder] = useState(false);

  const activeEffort = EFFORT_LEVELS[effort] ?? EFFORT_LEVELS[2];
  const extendedThinking = effort > 0;
  const isMaxEffort = effort === 3;
  const contextPct = Math.min(100, Math.round((contextTokensK / 200) * 100));

  const threadSequence = useRef(0);
  const streamTimerRef = useRef<number | null>(null);
  const feed = useScrollContinuity<HTMLElement>(activeId, true);

  const activeThread = threads.find((t) => t.id === activeId) ?? threads[0];
  if (!activeThread) throw new Error("A workspace needs an active conversation");

  const filteredThreads = useMemo(() => {
    const q = threadQuery.trim().toLowerCase();
    if (!q) return threads;
    return threads.filter((t) => t.title.toLowerCase().includes(q));
  }, [threads, threadQuery]);

  useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 641px)");
    const update = () => setDesktopPlaceholder(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => {
      mq.removeEventListener("change", update);
      if (streamTimerRef.current) window.clearInterval(streamTimerRef.current);
    };
  }, []);

  const stopStreaming = () => {
    if (streamTimerRef.current) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
    setStreamingMsgId(null);
  };

  const createNewChat = (replace = false) => {
    stopStreaming();
    const id = `new-thread-${++threadSequence.current}`;
    const fresh: Thread = {
      id,
      group: "Today",
      title: "New conversation",
      updated: "Just now",
      messages: [],
    };
    setThreads((prev) => (replace ? [fresh] : [fresh, ...prev]));
    setActiveId(id);
    setApprovalMode("ask");
  };

  const deleteThread = (id: string) => {
    for (const target of workspaces) {
      const key = composerKey(id, target);
      forgetDraft(key);
      forgetAttachments(key);
    }
    forgetTarget(id);
    feed.forgetPosition(id);
    const next = threads.filter((t) => t.id !== id);
    const first = next[0];
    if (!first) {
      createNewChat(true);
      return;
    }
    setThreads(next);
    if (activeId === id) {
      stopStreaming();
      setActiveId(first.id);
      setApprovalMode("ask");
    }
  };

  const streamReply = (targetThreadId: string, promptText: string) => {
    stopStreaming();
    const fullReply = buildAssistantReply(promptText, model, extendedThinking, citeSources);
    const replyId = `a-${Date.now()}`;
    const words = fullReply.content.split(" ");
    let cursor = 0;

    setStreamingMsgId(replyId);
    setThreads((prev) =>
      prev.map((t) =>
        t.id === targetThreadId
          ? {
              ...t,
              updated: "Just now",
              messages: [
                ...t.messages,
                {
                  id: replyId,
                  role: "assistant",
                  thinking: fullReply.thinking,
                  toolCall: fullReply.toolCall ? { ...fullReply.toolCall, status: "running" } : undefined,
                  content: "",
                },
              ],
            }
          : t,
      ),
    );

    streamTimerRef.current = window.setInterval(() => {
      cursor += 4;
      const done = cursor >= words.length;
      const partial = words.slice(0, cursor).join(" ");

      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? {
                ...t,
                messages: t.messages.map((m) =>
                  m.id === replyId
                    ? {
                        ...m,
                        content: partial,
                        toolCall: fullReply.toolCall
                          ? { ...fullReply.toolCall, status: done ? "done" : "running" }
                          : undefined,
                        code: done ? fullReply.code : undefined,
                        citations: done ? fullReply.citations : undefined,
                        meta: done ? fullReply.meta : undefined,
                      }
                    : m,
                ),
              }
            : t,
        ),
      );

      if (done) {
        stopStreaming();
      }
    }, 36);
  };

  const sendMessage = (text?: string) => {
    const content = (text ?? draft).trim();
    if (!content || streamingMsgId) return;

    const targetId = activeThread.id;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content,
      attachments: text === undefined && attachments.length ? [...attachments] : undefined,
    };

    setThreads((prev) =>
      prev.map((t) =>
        t.id === targetId
          ? {
              ...t,
              title:
                t.messages.length === 0 ? content.slice(0, 34) + (content.length > 34 ? "…" : "") : t.title,
              updated: "Just now",
              messages: [...t.messages, userMsg],
            }
          : t,
      ),
    );
    if (text === undefined) {
      forgetDraft();
      forgetAttachments();
    }
    streamReply(targetId, content);
    feed.scrollToEnd();
  };

  const regenerateLast = () => {
    if (streamingMsgId) return;
    const msgs = activeThread.messages;
    const lastUser = [...msgs].reverse().find((m) => m.role === "user");
    if (!lastUser) return;
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              messages: t.messages.slice(
                0,
                t.messages.length - (t.messages.at(-1)?.role === "assistant" ? 1 : 0),
              ),
            }
          : t,
      ),
    );
    streamReply(activeThread.id, lastUser.content);
  };

  const setFeedback = (msgId: string, val: "up" | "down") => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === msgId ? { ...m, feedback: m.feedback === val ? undefined : val } : m,
              ),
            }
          : t,
      ),
    );
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <h1 className="ut-sr-only">AI Chat Companion</h1>
      {/* Workspace App Frame — Permanent-to-Modal Responsive Sidebar Shell */}
      <SidebarShell
        className="ut-app-frame tpl-ai-shell"
        scope="container"
        sidebarTitle="Sessions"
        sidebarWidth={264}
        sidebar={
          <AiSidebarContent
            threadQuery={threadQuery}
            onThreadQueryChange={setThreadQuery}
            filteredThreads={filteredThreads}
            activeThreadId={activeThread.id}
            onCreateNewChat={() => createNewChat()}
            onSelectThread={(id) => {
              if (id === activeId) return;
              setApprovalMode("ask");
              stopStreaming();
              setActiveId(id);
            }}
            onDeleteThread={deleteThread}
          />
        }
      >
        {/* Right Main Conversation Pane */}
        <section data-scroll-boundary="contain" ref={feed.viewportRef}>
          <header className="ai-chat-header ut-scroll-header">
            <div className="site-row" style={{ gap: 6, minWidth: 0 }}>
              <AiSidebarHeaderTrigger />
              <button
                type="button"
                className="ut-btn ai-workspace-btn"
                data-variant="ghost"
                style={{ fontSize: "var(--ut-type-caption)", padding: "5px 9px" }}
                onClick={() => {
                  const next: WorkspaceTarget = workspaceTarget === "local" ? "worktree" : "local";
                  setApprovalMode("ask");
                  setWorkspaceTarget(next);
                }}
              >
                <Icon name="squares-four" size="sm" />
                <span className="ut-mono" style={{ fontSize: "var(--ut-type-caption)" }}>
                  <Swap stateKey={workspaceTarget} labels={workspaceLabels} />
                </span>
              </button>

              <Popover
                trigger={
                  <span className="site-row ut-mono" style={{ gap: 6, fontSize: "var(--ut-type-caption)" }}>
                    <span
                      aria-hidden="true"
                      style={{
                        width: 18,
                        height: 5,
                        borderRadius: 999,
                        background: "var(--ut-border-strong)",
                        overflow: "hidden",
                        display: "inline-flex",
                        flexShrink: 0,
                      }}
                    >
                      <span
                        style={{
                          width: `${Math.max(8, contextPct)}%`,
                          height: "100%",
                          background: contextPct > 75 ? "var(--ut-warning)" : "var(--ut-accent)",
                          transition: "width 240ms var(--ut-ease-out)",
                        }}
                      />
                    </span>
                    <RollingNumber reserveValue={200} value={contextTokensK} decimals={1} suffix="k" />
                    <span className="ai-ctx-cap ut-muted">/ 200k</span>
                  </span>
                }
                title="Context Window"
                description="Live token budget across system rules, attached files, and transcript history."
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 10, margin: "6px 0" }}>
                  <Progress
                    label={`${contextTokensK.toFixed(1)}k / 200k tokens (${contextPct}%)`}
                    value={contextPct}
                  />
                  <div
                    className="ut-mono ut-muted"
                    style={{ fontSize: "var(--ut-type-caption)", display: "grid", gap: 4 }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>System &amp; AGENTS.md</span>
                      <span>2.1k</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                      <span>Active Transcript</span>
                      <span>{Math.max(1.2, contextTokensK - 2.1).toFixed(1)}k</span>
                    </div>
                  </div>
                  <Button
                    onClick={() => {
                      setContextTokensK(3.8);
                    }}
                  >
                    <Icon name="sparkle" size="sm" /> Compact Context
                  </Button>
                </div>
              </Popover>
            </div>

            <div className="site-row" style={{ gap: 6, flexShrink: 0 }}>
              <button
                type="button"
                className="ut-btn ai-approval-btn"
                data-variant="ghost"
                style={{ fontSize: "var(--ut-type-caption)", padding: "5px 9px" }}
                onClick={() => {
                  const next = approvalMode === "ask" ? "auto-safe" : "ask";
                  setApprovalMode(next);
                }}
              >
                <Icon name="shield-check" size="sm" />
                <span className="ai-btn-text">
                  <Swap stateKey={approvalMode} labels={approvalLabels} />
                </span>
              </button>

              <Popover
                trigger={
                  <>
                    <Icon name="sliders-horizontal" size="sm" />
                    <span className="ai-btn-text">Parameters</span>
                  </>
                }
                title="Inference Controls"
                description="Tune sampling temperature and primary source citations."
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 12, margin: "8px 0" }}>
                  <Slider
                    label={`Temperature (${(temperature / 100).toFixed(2)})`}
                    value={temperature}
                    onValueChange={setTemperature}
                    min={0}
                    max={100}
                    step={5}
                  />
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontSize: "var(--ut-type-label)" }}>Cite Primary Sources</span>
                    <Switch
                      checked={citeSources}
                      onCheckedChange={setCiteSources}
                      aria-label="Cite primary sources"
                    />
                  </div>
                </div>
              </Popover>
            </div>
          </header>

          {/* Scrollable Transcript */}
          <div className="ut-scroll-body">
            <div
              className="ai-chat-transcript"
              style={{
                maxWidth: 796,
                width: "100%",
                margin: "0 auto",
                display: "flex",
                flexDirection: "column",
                gap: 22,
              }}
            >
              {activeThread.messages.length === 0 ? (
                <div
                  style={{
                    padding: "36px 0 12px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 18,
                    textAlign: "center",
                  }}
                >
                  <span className="ut-avatar" data-size="lg" data-tone="accent" data-shape="circle">
                    <Icon name="sparkle" size="md" />
                  </span>
                  <div>
                    <h2 className="ut-display" style={{ fontSize: "1.65rem", margin: "0 0 6px" }}>
                      What are we crafting today?
                    </h2>
                    <p className="ut-muted" style={{ margin: 0, fontSize: "var(--ut-type-body)" }}>
                      Ask Utsuri Assistant about OKLCH contrast math, Portal stacking, or WebGL2 optics.
                    </p>
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                      gap: 10,
                      width: "100%",
                      maxWidth: 640,
                      textAlign: "left",
                    }}
                  >
                    {STARTER_PROMPTS.map((item) => (
                      <button
                        key={item.title}
                        type="button"
                        className="ut-card"
                        onClick={() => sendMessage(item.prompt)}
                        style={{
                          padding: "12px 14px",
                          cursor: "pointer",
                          textAlign: "left",
                          display: "flex",
                          flexDirection: "column",
                          gap: 4,
                        }}
                      >
                        <strong style={{ fontSize: "var(--ut-type-label)", color: "var(--ut-text)" }}>
                          {item.title}
                        </strong>
                        <span
                          className="ut-muted"
                          style={{ fontSize: "var(--ut-type-caption)", lineHeight: 1.45 }}
                        >
                          {item.desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeThread.messages.map((msg, idx) => {
                  const isStreamingThis = msg.id === streamingMsgId;
                  if (msg.role === "user") {
                    return (
                      <div
                        key={msg.id}
                        style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}
                      >
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="site-row" style={{ gap: 6 }}>
                            {msg.attachments.map((file) => (
                              <span
                                key={file}
                                className="ut-tag ut-mono"
                                style={{ fontSize: "var(--ut-type-caption)" }}
                              >
                                <Icon name="swatches" size="sm" /> {file}
                              </span>
                            ))}
                          </div>
                        )}
                        <div
                          className="ut-msg-text"
                          style={{
                            maxWidth: "min(600px, 85%)",
                            padding: "10px 15px",
                            borderRadius: "16px 16px 4px 16px",
                            background: "var(--ut-surface-raised)",
                            border: "1px solid var(--ut-border-strong)",
                            color: "var(--ut-text)",
                            fontSize: "var(--ut-type-body)",
                            lineHeight: 1.55,
                          }}
                        >
                          {msg.content}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <article key={msg.id} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                      <span
                        className="ut-avatar"
                        data-size="sm"
                        data-tone="accent"
                        data-shape="circle"
                        style={{ marginTop: 2 }}
                      >
                        U
                      </span>
                      <div
                        style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 10 }}
                      >
                        {msg.thinking && (
                          <details className="ut-thinking">
                            <summary>
                              <Icon name="sparkle" size="sm" />
                              <span>Thought for {msg.thinking.duration}</span>
                            </summary>
                            <div className="ut-thinking-body">
                              {msg.thinking.steps.map((s) => (
                                <span key={s}>• {s}</span>
                              ))}
                            </div>
                          </details>
                        )}

                        {msg.toolCall && (
                          <div
                            className="ut-mono"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              alignSelf: "flex-start",
                              maxWidth: "100%",
                              minWidth: 0,
                              padding: "4px 10px",
                              borderRadius: "var(--ut-radius-sm)",
                              border: "1px solid var(--ut-border)",
                              background: "var(--ut-surface-sunken)",
                              fontSize: "var(--ut-type-caption)",
                              color: "var(--ut-text-muted)",
                            }}
                          >
                            <Icon
                              name={msg.toolCall.status === "done" ? "check-circle" : "sparkle"}
                              size="sm"
                            />
                            <span
                              style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                            >
                              {msg.toolCall.name}(<code>{msg.toolCall.target}</code>)
                            </span>
                          </div>
                        )}

                        <div
                          className="ut-msg-text"
                          aria-busy={isStreamingThis}
                          style={{
                            fontSize: "var(--ut-type-body)",
                            lineHeight: 1.65,
                            whiteSpace: "pre-line",
                            color: "var(--ut-text)",
                          }}
                        >
                          {renderInlineMarkdown(msg.content)}
                          {isStreamingThis && <span className="ut-stream-cursor" aria-hidden="true" />}
                        </div>

                        {msg.code && (
                          <CodeBlock code={msg.code.body} lang={msg.code.lang} filename={msg.code.filename} />
                        )}

                        {msg.citations && msg.citations.length > 0 && (
                          <div className="site-row" style={{ gap: 6 }}>
                            {msg.citations.map((src, cIdx) => (
                              <span
                                key={src}
                                className="ut-tag ut-mono"
                                style={{ fontSize: "var(--ut-type-caption)" }}
                              >
                                [{cIdx + 1}] {src}
                              </span>
                            ))}
                          </div>
                        )}

                        {!isStreamingThis && (
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: 8,
                              flexWrap: "wrap",
                            }}
                          >
                            <div className="site-row" style={{ gap: 6 }}>
                              <CopyButton label="Copy response" value={msg.content} iconOnly />
                              {idx === activeThread.messages.length - 1 && (
                                <button
                                  type="button"
                                  className="ut-icon-btn"
                                  data-variant="ghost"
                                  data-size="sm"
                                  aria-label="Regenerate response"
                                  onClick={regenerateLast}
                                >
                                  <Icon name="arrow-counter-clockwise" size="sm" />
                                </button>
                              )}
                              <Toggle
                                variant="reaction"
                                pressed={msg.feedback === "up"}
                                aria-label="Helpful response"
                                onPressedChange={() => setFeedback(msg.id, "up")}
                              >
                                <Icon name="thumbs-up" size="sm" />
                              </Toggle>
                              <Toggle
                                variant="reaction"
                                pressed={msg.feedback === "down"}
                                aria-label="Unhelpful response"
                                onPressedChange={() => setFeedback(msg.id, "down")}
                              >
                                <Icon name="thumbs-down" size="sm" />
                              </Toggle>
                            </div>
                            {msg.meta && (
                              <span
                                className="ut-mono ut-muted"
                                style={{ fontSize: "var(--ut-type-caption)" }}
                              >
                                {msg.meta}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>

          {/* Sticky Bottom Composer Dock */}
          <div className="ut-scroll-footer" style={{ padding: "8px 20px 16px" }}>
            <div style={{ maxWidth: 760, margin: "0 auto" }}>
              <form
                className="ut-composer"
                onSubmit={(e) => {
                  e.preventDefault();
                  sendMessage();
                }}
              >
                {attachments.length > 0 && (
                  <div className="site-row" style={{ gap: 6 }}>
                    {attachments.map((file) => (
                      <span
                        key={file}
                        className="ut-tag ut-mono"
                        style={{ fontSize: "var(--ut-type-caption)", gap: 6 }}
                      >
                        <Icon name="swatches" size="sm" />
                        {file}
                        <button
                          type="button"
                          aria-label={`Remove ${file}`}
                          onClick={() => setAttachments((prev) => prev.filter((f) => f !== file))}
                          style={{
                            border: 0,
                            background: "transparent",
                            color: "inherit",
                            cursor: "pointer",
                            padding: 0,
                            display: "inline-flex",
                          }}
                        >
                          <Icon name="x" size="sm" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <ComposerInput
                  className="ut-composer-input"
                  rows={2}
                  key={composer}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={
                    desktopPlaceholder
                      ? "Message Utsuri Assistant… (Enter to send, Shift+Enter for new line)"
                      : "Message Utsuri Assistant…"
                  }
                  aria-label="Message Utsuri Assistant"
                />

                <style>{`
                  .ut-effort-scrubber {
                    display: inline-flex;
                    align-items: center;
                    gap: 8px;
                    height: var(--ut-touch-target, 30px);
                    padding: 0 10px;
                    border-radius: var(--ut-radius-sm);
                    border: 1px solid var(--ut-border);
                    background: var(--ut-surface-sunken);
                    transition: border-color 180ms var(--ut-ease-out), background 180ms var(--ut-ease-out);
                  }
                  .ut-effort-scrubber[data-max="true"] {
                    border-color: color-mix(in oklch, var(--ut-warning) 56%, var(--ut-border));
                    background: color-mix(in oklch, var(--ut-warning) 7%, var(--ut-surface-sunken));
                  }
                  .ut-effort-track {
                    position: relative;
                    width: 64px;
                    height: var(--ut-touch-target, 18px);
                    display: flex;
                    align-items: center;
                  }
                  .ut-effort-rail {
                    pointer-events: none;
                    position: relative;
                    width: 100%;
                    height: 3px;
                    border-radius: 999px;
                    background: var(--ut-border-strong);
                    overflow: hidden;
                  }
                  .ut-effort-fill {
                    position: relative;
                    height: 100%;
                    border-radius: inherit;
                    background: var(--ut-accent);
                    transition: width 170ms var(--ut-ease-out), background 180ms var(--ut-ease-out);
                    overflow: hidden;
                  }
                  .ut-effort-scrubber[data-max="true"] .ut-effort-fill {
                    background: linear-gradient(
                      90deg,
                      var(--ut-accent) 0%,
                      var(--ut-warning) 100%
                    );
                  }
                  .ut-effort-scrubber[data-max="true"] .ut-effort-fill::after {
                    content: "";
                    position: absolute;
                    inset: 0;
                    background: linear-gradient(
                      90deg,
                      transparent 0%,
                      rgba(255, 255, 255, 0.72) 50%,
                      transparent 100%
                    );
                    transform: translateX(-100%);
                    animation: ut-effort-sweep 1.8s var(--ut-ease-in-out) infinite;
                  }
                  .ut-effort-dots {
                    position: absolute;
                    inset: 0;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    pointer-events: none;
                  }
                  .ut-effort-dot {
                    width: 3px;
                    height: 3px;
                    border-radius: 50%;
                    background: var(--ut-surface);
                    opacity: 0.55;
                  }
                  .ut-effort-thumb {
                    position: absolute;
                    top: 50%;
                    width: 11px;
                    height: 11px;
                    border-radius: 50%;
                    background: var(--ut-surface-raised);
                    border: 1.5px solid var(--ut-accent);
                    transform: translate(-50%, -50%);
                    pointer-events: none;
                    transition: left 170ms var(--ut-ease-spring), border-color 180ms var(--ut-ease-out), transform 180ms var(--ut-ease-spring);
                  }
                  .ut-effort-scrubber[data-max="true"] .ut-effort-thumb {
                    border-color: var(--ut-warning);
                    background: var(--ut-warning);
                    animation: ut-effort-detent 320ms var(--ut-ease-spring) both;
                  }
                  .ut-effort-input {
                    position: absolute;
                    inset: 0;
                    width: 100%;
                    height: 100%;
                    margin: 0;
                    opacity: 0;
                    cursor: pointer;
                  }
                  .ut-effort-input:focus-visible + .ut-effort-rail {
                    outline: 2px solid var(--ut-focus);
                    outline-offset: 4px;
                  }
                  .ut-effort-label {
                    font-size: var(--ut-type-caption);
                    font-weight: 500;
                    color: var(--ut-text-muted);
                    transition: color 180ms var(--ut-ease-out);
                  }
                  .ut-effort-scrubber[data-max="true"] .ut-effort-label {
                    color: var(--ut-text);
                    font-weight: 600;
                  }
                  @keyframes ut-effort-sweep {
                    0% { transform: translateX(-110%); }
                    55%, 100% { transform: translateX(120%); }
                  }
                  @keyframes ut-effort-detent {
                    0% { transform: translate(-50%, -50%) scale(0.85); }
                    50% { transform: translate(-50%, -50%) scale(1.26); }
                    100% { transform: translate(-50%, -50%) scale(1); }
                  }
                  @media (prefers-reduced-motion: reduce) {
                    .ut-effort-scrubber[data-max="true"] .ut-effort-fill::after,
                    .ut-effort-scrubber[data-max="true"] .ut-effort-thumb {
                      animation: none;
                    }
                  }
                  .ai-chat-header {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                    padding: 10px 14px;
                    min-width: 0;
                  }
                  .ai-chat-transcript {
                    padding: 20px 18px 14px;
                    min-width: 0;
                  }
                  .ai-composer-bar {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                    flex-wrap: wrap;
                  }
                  .ai-composer-primary {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    flex-wrap: wrap;
                    min-width: 0;
                  }
                  .ai-composer-model {
                    width: 214px;
                    max-width: 100%;
                    min-width: 0;
                  }
                  .ai-composer-model .ut-select-trigger {
                    white-space: nowrap;
                  }
                  .ai-composer-actions {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    margin-left: auto;
                  }
                  .ai-composer-actions > .ut-btn {
                    flex: none;
                  }
                  .ai-composer-actions > .site-row {
                    flex: 1 1 0;
                    min-inline-size: 0;
                  }
                  @media (max-width: 640px) {
                    .ai-chat-header {
                      padding: 8px 10px;
                    }
                    .ai-workspace-btn,
                    .ai-btn-text,
                    .ai-ctx-cap {
                      display: none;
                    }
                    .ai-chat-transcript {
                      padding: 14px 12px 10px;
                    }
                    .ai-composer-primary {
                      width: 100%;
                    }
                    .ai-composer-model {
                      flex: 1 1 190px;
                      width: auto;
                    }
                    .ai-composer-actions {
                      width: 100%;
                      justify-content: space-between;
                      margin-left: 0;
                    }
                  }
                `}</style>

                <div className="ut-composer-bar ai-composer-bar">
                  <div className="ai-composer-primary">
                    <div className="ai-composer-model">
                      <Select
                        name="ai-model"
                        label="Model"
                        hideLabel
                        value={model}
                        onValueChange={setModel}
                        options={[
                          { value: "utsuri-reasoner-v2", label: "Utsuri Reasoner v2" },
                          { value: "utsuri-fast-mini", label: "Utsuri Fast Mini" },
                          { value: "utsuri-optics-coder", label: "Utsuri Optics Coder" },
                        ]}
                      />
                    </div>

                    <div
                      className="ut-effort-scrubber"
                      data-max={isMaxEffort ? "true" : undefined}
                      title="Drag to adjust reasoning effort"
                    >
                      <div className="ut-effort-track">
                        <input
                          type="range"
                          className="ut-effort-input"
                          aria-label="Reasoning effort"
                          aria-valuetext={activeEffort.label}
                          min={0}
                          max={3}
                          step={1}
                          value={effort}
                          onChange={(e) => setEffort(Number(e.target.value))}
                        />
                        <div className="ut-effort-rail">
                          <div className="ut-effort-fill" style={{ width: `${(effort / 3) * 100}%` }} />
                        </div>
                        <div className="ut-effort-dots" aria-hidden="true">
                          {[0, 1, 2, 3].map((i) => (
                            <span key={i} className="ut-effort-dot" />
                          ))}
                        </div>
                        <span
                          className="ut-effort-thumb"
                          style={{ left: `${(effort / 3) * 100}%` }}
                          aria-hidden="true"
                        />
                      </div>
                      <span className="ut-effort-label">
                        <Swap stateKey={activeEffort.label} reserve={EFFORT_LEVELS.map((item) => item.label)}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
                            {isMaxEffort && <Icon name="sparkle" size="sm" />}
                            {activeEffort.label}
                          </span>
                        </Swap>
                      </span>
                    </div>
                  </div>

                  <div className="ai-composer-actions">
                    <div className="site-row" style={{ gap: 4 }}>
                      <button
                        type="button"
                        className="ut-btn"
                        data-variant="ghost"
                        style={{
                          padding: "4px 8px",
                          fontSize: "var(--ut-type-caption)",
                          minHeight: "var(--ut-touch-target, 28px)",
                        }}
                        onClick={() => {
                          const sample = "gruvbox-medium.itermcolors";
                          if (!attachments.includes(sample)) setAttachments((prev) => [...prev, sample]);
                        }}
                      >
                        <Icon name="upload-simple" size="sm" /> Attach
                      </button>
                      <Toggle variant="reaction" pressed={webSearch} onPressedChange={setWebSearch}>
                        <Icon name="magnifying-glass" size="sm" /> Search
                      </Toggle>
                    </div>

                    <Button
                      variant={streamingMsgId ? "danger" : "primary"}
                      type={streamingMsgId ? "button" : "submit"}
                      disabled={!streamingMsgId && !draft.trim()}
                      onClick={
                        streamingMsgId
                          ? (event) => {
                              event.preventDefault();
                              stopStreaming();
                            }
                          : undefined
                      }
                    >
                      <Icon name={streamingMsgId ? "stop" : "paper-plane-tilt"} size="sm" />
                      <Swap stateKey={streamingMsgId ? "stop" : "send"} labels={sendLabels} />
                    </Button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </section>
      </SidebarShell>
    </div>
  );
}
