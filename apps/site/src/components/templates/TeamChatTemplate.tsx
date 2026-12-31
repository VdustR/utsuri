import React, { useMemo, useRef, useState } from "react";
import {
  SearchInput,
  ComposerInput,
  insertComposerText,
  isComposingKey,
  useScrollContinuity,
  useScopedState,
  Button,
  Icon,
  SidebarShell,
  Toggle,
  useSidebar,
} from "utsuri";
import { CodeBlock } from "../CodeBlock";

type Presence = "online" | "idle" | "dnd";
type AvatarTone = "accent" | "success" | "warning" | "danger" | "neutral";

interface Member {
  id: string;
  name: string;
  handle: string;
  initials: string;
  role: string;
  tone: AvatarTone;
  status: Presence;
}

interface Reaction {
  emoji: string;
  count: number;
  active: boolean;
}

interface ThreadReply {
  id: string;
  authorId: string;
  time: string;
  text: string;
}

interface ChannelMessage {
  id: string;
  authorId: string;
  time: string;
  text: string;
  code?: string;
  card?: { badge: string; title: string; subtitle: string };
  pinned?: boolean;
  reactions: Reaction[];
  replies: ThreadReply[];
}

interface Channel {
  id: string;
  kind: "channel" | "dm";
  name: string;
  topic: string;
  unread: number;
  memberId?: string;
  messages: ChannelMessage[];
}

const MEMBERS: Record<string, Member> & { mika: Member } = {
  vdustr: {
    id: "vdustr",
    name: "VdustR",
    handle: "@vdustr",
    initials: "VD",
    role: "Creator",
    tone: "accent",
    status: "online",
  },
  mika: {
    id: "mika",
    name: "Mika Sato",
    handle: "@mika",
    initials: "MS",
    role: "Design Eng",
    tone: "success",
    status: "online",
  },
  ren: {
    id: "ren",
    name: "Ren Takahashi",
    handle: "@ren",
    initials: "RT",
    role: "Optics",
    tone: "warning",
    status: "idle",
  },
  kai: {
    id: "kai",
    name: "Kai Lin",
    handle: "@kai",
    initials: "KL",
    role: "A11y & Docs",
    tone: "danger",
    status: "dnd",
  },
};

const INITIAL_CHANNELS: [Channel, ...Channel[]] = [
  {
    id: "design-systems",
    kind: "channel",
    name: "design-systems",
    topic: "OKLCH token math, .itermcolors harmony, and component API reviews",
    unread: 0,
    messages: [
      {
        id: "ds-1",
        authorId: "mika",
        time: "10:14 AM",
        text: "Just tested Everforest Medium Light against the new KPI sparklines and contrast solver — every neutral step stays above 4.8:1 even on subtle sunken cards.",
        pinned: true,
        reactions: [
          { emoji: "✨", count: 4, active: true },
          { emoji: "🎯", count: 2, active: false },
        ],
        replies: [
          {
            id: "r1",
            authorId: "kai",
            time: "10:17 AM",
            text: "Verified in Chrome DevTools forced-colors mode too — zero missing focus rings.",
          },
          {
            id: "r2",
            authorId: "vdustr",
            time: "10:19 AM",
            text: "Love how warm the paper cast stays instead of drifting to sterile #f5f5f5.",
          },
        ],
      },
      {
        id: "ds-2",
        authorId: "mika",
        time: "10:15 AM",
        text: "Also pushed the Origin-Biased FLIP dialog PR so modals emerge directly from their trigger without distorting heading kerning.",
        card: {
          badge: "PR #142 · Merged",
          title: "feat(react): add Origin-Biased FLIP dialog & Safe Triangle submenu",
          subtitle: "+214 −38 · packages/utsuri/src/optics, packages/utsuri · All 78 browser checks green",
        },
        reactions: [{ emoji: "🚀", count: 5, active: false }],
        replies: [],
      },
      {
        id: "ds-3",
        authorId: "ren",
        time: "10:28 AM",
        text: "Quick reminder: when authoring new interactive pills, keep hover-in at 110ms and hover-out at 240ms so the optical decay stays consistent across the whole workspace.",
        code: `transition: background var(--ut-dur-hover-out) var(--ut-ease-out);`,
        reactions: [{ emoji: "👀", count: 3, active: false }],
        replies: [
          {
            id: "r3",
            authorId: "mika",
            time: "10:31 AM",
            text: "Applied that exact curve to .ut-reaction and .ut-msg-row!",
          },
        ],
      },
      {
        id: "ds-4",
        authorId: "kai",
        time: "10:36 AM",
        text: "Could we keep the channel name in view while I scroll back through a long thread? I keep checking the sidebar to see where I am.",
        reactions: [{ emoji: "👍", count: 2, active: false }],
        replies: [],
      },
      {
        id: "ds-5",
        authorId: "mika",
        time: "10:39 AM",
        text: "Try the new header here. The messages slide under the search field, and the pinned filter stays within reach.",
        reactions: [],
        replies: [],
      },
      {
        id: "ds-6",
        authorId: "ren",
        time: "10:42 AM",
        text: "What happens when the topic wraps onto a second line?",
        reactions: [],
        replies: [],
      },
      {
        id: "ds-7",
        authorId: "kai",
        time: "10:44 AM",
        text: "Open the thread next to this channel and narrow the window. You can still read the topic and search the conversation.",
        reactions: [{ emoji: "🙌", count: 3, active: false }],
        replies: [],
      },
    ],
  },
  {
    id: "optics-webgl",
    kind: "channel",
    name: "optics-webgl",
    topic: "Single-canvas WebGL2 Studio Specular shader & 0-FPS idle sleep telemetry",
    unread: 3,
    messages: [
      {
        id: "op-1",
        authorId: "ren",
        time: "09:42 AM",
        text: "Measured GPU idle draw on M3 Pro after 10 minutes on the component gallery: flat 0.0% once all morph capsules settle below epsilon.",
        reactions: [
          { emoji: "⚡", count: 6, active: true },
          { emoji: "🔥", count: 2, active: false },
        ],
        replies: [],
      },
      {
        id: "op-2",
        authorId: "kai",
        time: "09:50 AM",
        text: "Confirmed light-mode rim boost makes specular grazing visible on Everforest parchment without turning into neon glow.",
        reactions: [{ emoji: "👍", count: 3, active: false }],
        replies: [],
      },
    ],
  },
  {
    id: "release-train",
    kind: "channel",
    name: "release-train",
    topic: "Changesets, npm pack audits, and Astro site builds",
    unread: 0,
    messages: [
      {
        id: "rt-1",
        authorId: "kai",
        time: "Yesterday",
        text: "utsuri passed bun pm pack --dry-run and Apache-2.0 license verification.",
        pinned: true,
        reactions: [{ emoji: "✅", count: 4, active: false }],
        replies: [],
      },
    ],
  },
  {
    id: "dm-mika",
    kind: "dm",
    name: "Mika Sato",
    memberId: "mika",
    topic: "Direct message · Design Engineer",
    unread: 1,
    messages: [
      {
        id: "dm-1",
        authorId: "mika",
        time: "11:02 AM",
        text: "Hey! Try switching the .itermcolors preset in the top-right drawer while you have this DM and a thread open — every presence dot and reaction pill adapts live.",
        reactions: [{ emoji: "🎨", count: 1, active: false }],
        replies: [],
      },
    ],
  },
  {
    id: "dm-ren",
    kind: "dm",
    name: "Ren Takahashi",
    memberId: "ren",
    topic: "Direct message · WebGL2 Optics",
    unread: 0,
    messages: [
      {
        id: "dm-2",
        authorId: "ren",
        time: "Yesterday",
        text: "Safe Triangle unit tests are 5/5 green in packages/utsuri/test/optics.test.ts.",
        reactions: [],
        replies: [],
      },
    ],
  },
];

const QUICK_EMOJIS = ["👍", "🔥", "👀", "✨"] as const;

function TeamSidebarTrigger() {
  const { isCompact, open, toggle } = useSidebar();
  if (!isCompact && open) return null;
  return (
    <button
      type="button"
      className="ut-icon-btn"
      data-variant="ghost"
      data-size="sm"
      aria-label={isCompact ? "Open channels drawer" : "Open sidebar"}
      onClick={toggle}
    >
      <Icon name="sidebar-simple" size="sm" />
    </button>
  );
}

interface TeamSidebarContentProps {
  publicChannels: Channel[];
  dmChannels: Channel[];
  activeChannelId: string;
  onSelectChannel: (id: string) => void;
}

function TeamSidebarContent({
  publicChannels,
  dmChannels,
  activeChannelId,
  onSelectChannel,
}: TeamSidebarContentProps) {
  const { isCompact, setOpen, closeMobile } = useSidebar();

  return (
    <>
      <div
        className="ut-scroll-header"
        style={{
          padding: isCompact ? "0 0 12px" : "12px 14px",
          display: "flex",
          flexDirection: "column",
          gap: 6,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
            <span className="ut-avatar" data-size="sm" data-tone="accent">
              KS
            </span>
            <strong
              className="ut-display"
              style={{
                fontSize: "var(--ut-type-body)",
                lineHeight: 1.15,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              Utsuri Studio
            </strong>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}>
            <span
              className="ut-badge"
              data-tone="success"
              style={{ flex: "none", fontSize: "var(--ut-type-caption)" }}
            >
              Live
            </span>
            {!isCompact && (
              <button
                type="button"
                className="ut-icon-btn"
                data-variant="ghost"
                data-size="sm"
                aria-label="Collapse sidebar"
                onClick={() => setOpen(false)}
              >
                <Icon name="sidebar-simple" size="sm" />
              </button>
            )}
          </div>
        </div>
        <span
          className="ut-mono ut-muted"
          style={{ fontSize: "var(--ut-type-caption)", whiteSpace: "nowrap" }}
        >
          4 members · 2 online
        </span>
      </div>

      <nav
        className="ut-nav"
        aria-label="Workspace channels"
        style={{ paddingBlock: 10, paddingInline: isCompact ? undefined : 8 }}
      >
        <div className="ut-nav-group">
          <span className="ut-nav-heading">Channels</span>
          {publicChannels.map((ch) => {
            const active = ch.id === activeChannelId;
            return (
              <button
                key={ch.id}
                type="button"
                className="ut-nav-link"
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  onSelectChannel(ch.id);
                  closeMobile();
                }}
                style={{
                  justifyContent: "space-between",
                  fontWeight: active || ch.unread > 0 ? 600 : undefined,
                  color: active || ch.unread > 0 ? "var(--ut-text)" : undefined,
                }}
              >
                <span>
                  <span className="ut-mono ut-muted" style={{ marginRight: 6 }}>
                    #
                  </span>
                  {ch.name}
                </span>
                {ch.unread > 0 && (
                  <span
                    className="ut-badge"
                    data-tone="accent"
                    style={{ fontSize: "var(--ut-type-caption)", padding: "0 6px" }}
                  >
                    {ch.unread}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="ut-nav-group">
          <span className="ut-nav-heading">Direct Messages</span>
          {dmChannels.map((ch) => {
            const active = ch.id === activeChannelId;
            const member = ch.memberId ? MEMBERS[ch.memberId] : undefined;
            return (
              <button
                key={ch.id}
                type="button"
                className="ut-nav-link"
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  onSelectChannel(ch.id);
                  closeMobile();
                }}
                style={{
                  justifyContent: "space-between",
                  fontWeight: active || ch.unread > 0 ? 600 : undefined,
                  color: active || ch.unread > 0 ? "var(--ut-text)" : undefined,
                }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  {member && (
                    <span className="ut-avatar" data-size="sm" data-tone={member.tone} data-shape="circle">
                      {member.initials}
                      <span className="ut-avatar-status" data-status={member.status} />
                    </span>
                  )}
                  <span>{ch.name}</span>
                </span>
                {ch.unread > 0 && (
                  <span
                    className="ut-badge"
                    data-tone="accent"
                    style={{ fontSize: "var(--ut-type-caption)", padding: "0 6px" }}
                  >
                    {ch.unread}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <div
        className="ut-scroll-footer"
        style={{
          padding: isCompact ? "10px 0 0" : "10px 12px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span className="ut-avatar" data-size="sm" data-tone="accent" data-shape="circle">
            VD
            <span className="ut-avatar-status" data-status="online" />
          </span>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <strong style={{ fontSize: "var(--ut-type-caption)" }}>VdustR</strong>
            <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
              Active · In flow
            </span>
          </div>
        </div>
        <Icon name="gear-six" size="sm" className="ut-muted" />
      </div>
    </>
  );
}

export function TeamChatTemplate() {
  const [channels, setChannels] = useState<Channel[]>(INITIAL_CHANNELS);
  const [activeChannelId, setActiveChannelId] = useState<string>(INITIAL_CHANNELS[0].id);
  const [activeThreadMsgId, setActiveThreadMsgId] = useState<string | null>();
  const [searchQuery, setSearchQuery] = useScopedState(activeChannelId, "");
  const [onlyPinned, setOnlyPinned] = useScopedState(activeChannelId, false);
  const composerInput = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft, clearDraft] = useScopedState(activeChannelId, "");
  const [typing, setTyping] = useState(new Map<string, string>());
  const typingAuthor = typing.get(activeChannelId);
  const replies = useRef(new Map<number, string>());
  React.useEffect(() => {
    const timers = replies.current;
    return () => timers.forEach((_, timer) => window.clearTimeout(timer));
  }, []);

  const feed = useScrollContinuity<HTMLElement>(activeChannelId, true);

  const activeChannel = channels.find((c) => c.id === activeChannelId) ?? channels[0] ?? INITIAL_CHANNELS[0];
  const threadId = activeThreadMsgId === undefined ? activeChannel.messages[0]?.id : activeThreadMsgId;
  const activeThreadMsg = activeChannel.messages.find((message) => message.id === threadId);
  const threadKey = JSON.stringify([activeChannelId, threadId]);
  const thread = useScrollContinuity<HTMLElement>(threadKey, true);
  const [threadDraft, setThreadDraft, clearReply] = useScopedState(threadKey, "");
  const threadTrigger = useRef<HTMLButtonElement>(null);
  const threadClose = useRef<HTMLButtonElement>(null);

  const openThread = (id: string, trigger: HTMLButtonElement) => {
    threadTrigger.current = trigger;
    setActiveThreadMsgId(id);
    requestAnimationFrame(() => threadClose.current?.focus({ preventScroll: true }));
  };

  const closeThread = () => {
    setActiveThreadMsgId(null);
    requestAnimationFrame(() => threadTrigger.current?.focus({ preventScroll: true }));
  };

  const visibleMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeChannel.messages.filter((m) => {
      if (onlyPinned && !m.pinned) return false;
      if (!q) return true;
      const author = MEMBERS[m.authorId];
      return m.text.toLowerCase().includes(q) || author?.name.toLowerCase().includes(q);
    });
  }, [activeChannel.messages, onlyPinned, searchQuery]);

  const selectChannel = (id: string) => {
    setActiveChannelId(id);
    setActiveThreadMsgId(null);
    setChannels((prev) => prev.map((c) => (c.id === id ? { ...c, unread: 0 } : c)));
  };

  const toggleReaction = (msgId: string, emoji: string) => {
    setChannels((prev) =>
      prev.map((ch) => {
        if (ch.id !== activeChannel.id) return ch;
        return {
          ...ch,
          messages: ch.messages.map((m) => {
            if (m.id !== msgId) return m;
            const existing = m.reactions.find((r) => r.emoji === emoji);
            if (existing) {
              const nextCount = existing.active ? existing.count - 1 : existing.count + 1;
              return {
                ...m,
                reactions:
                  nextCount <= 0
                    ? m.reactions.filter((r) => r.emoji !== emoji)
                    : m.reactions.map((r) =>
                        r.emoji === emoji ? { ...r, count: nextCount, active: !r.active } : r,
                      ),
              };
            }
            return { ...m, reactions: [...m.reactions, { emoji, count: 1, active: true }] };
          }),
        };
      }),
    );
  };

  const togglePin = (msgId: string) => {
    setChannels((prev) =>
      prev.map((ch) =>
        ch.id !== activeChannel.id
          ? ch
          : {
              ...ch,
              messages: ch.messages.map((m) => (m.id === msgId ? { ...m, pinned: !m.pinned } : m)),
            },
      ),
    );
  };

  const sendChannelMessage = () => {
    const text = draft.trim();
    if (!text) return;
    const chId = activeChannel.id;
    const now = "Just now";
    const newMsg: ChannelMessage = {
      id: `msg-${Date.now()}`,
      authorId: "vdustr",
      time: now,
      text,
      reactions: [],
      replies: [],
    };
    setChannels((prev) =>
      prev.map((ch) => (ch.id === chId ? { ...ch, messages: [...ch.messages, newMsg] } : ch)),
    );
    clearDraft();
    feed.scrollToEnd();

    const responder = (activeChannel.memberId ? MEMBERS[activeChannel.memberId] : undefined) ?? MEMBERS.mika;
    setTyping((prev) => new Map(prev).set(chId, responder.name));
    const timer = window.setTimeout(() => {
      replies.current.delete(timer);
      setChannels((prev) =>
        prev.map((ch) =>
          ch.id === chId
            ? {
                ...ch,
                messages: [
                  ...ch.messages,
                  {
                    id: `reply-${Date.now()}`,
                    authorId: responder.id,
                    time: "Just now",
                    text: `Got it — tracking "${text.slice(0, 48)}${text.length > 48 ? "…" : ""}" in #${ch.name}.`,
                    reactions: [{ emoji: "👍", count: 1, active: false }],
                    replies: [],
                  },
                ],
              }
            : ch,
        ),
      );
      if ([...replies.current.values()].includes(chId)) return;
      setTyping((prev) => {
        const next = new Map(prev);
        next.delete(chId);
        return next;
      });
    }, 950);
    replies.current.set(timer, chId);
  };

  const sendThreadReply = () => {
    const text = threadDraft.trim();
    if (!text || !activeThreadMsg) return;
    const msgId = activeThreadMsg.id;
    const chId = activeChannel.id;
    setChannels((prev) =>
      prev.map((ch) =>
        ch.id !== chId
          ? ch
          : {
              ...ch,
              messages: ch.messages.map((m) =>
                m.id === msgId
                  ? {
                      ...m,
                      replies: [
                        ...m.replies,
                        { id: `tr-${Date.now()}`, authorId: "vdustr", time: "Just now", text },
                      ],
                    }
                  : m,
              ),
            },
      ),
    );
    clearReply();
    thread.scrollToEnd();
  };

  const publicChannels = channels.filter((c) => c.kind === "channel");
  const dmChannels = channels.filter((c) => c.kind === "dm");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <h1 className="ut-sr-only">Utsuri Studio Team Chat</h1>
      <SidebarShell
        className="ut-app-frame tpl-team-shell"
        scope="container"
        sidebarTitle="Channels"
        sidebarWidth={244}
        data-thread-open={activeThreadMsg ? "" : undefined}
        data-thread-selected={activeThreadMsgId && activeThreadMsg ? "" : undefined}
        sidebar={
          <TeamSidebarContent
            publicChannels={publicChannels}
            dmChannels={dmChannels}
            activeChannelId={activeChannel.id}
            onSelectChannel={selectChannel}
          />
        }
      >
        {/* Center Message Feed */}
        <section data-scroll-boundary="contain" ref={feed.viewportRef}>
          <header
            className="ut-scroll-header"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              padding: "10px 16px",
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, flex: "1 1 16rem", minWidth: 0 }}>
              <TeamSidebarTrigger />
              <div style={{ minWidth: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <strong className="ut-display" style={{ fontSize: "1rem" }}>
                    {activeChannel.kind === "channel" ? `# ${activeChannel.name}` : activeChannel.name}
                  </strong>
                  <span className="ut-tag ut-mono" style={{ fontSize: "var(--ut-type-caption)" }}>
                    {activeChannel.messages.length} msgs
                  </span>
                </div>
                <p
                  className="ut-muted"
                  style={{
                    margin: "2px 0 0",
                    fontSize: "var(--ut-type-caption)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {activeChannel.topic}
                </p>
              </div>
            </div>

            <div
              className="site-row"
              style={{
                gap: 8,
                flex: "1 1 16rem",
                maxWidth: "18rem",
                minWidth: 0,
                justifyContent: "flex-end",
              }}
            >
              <Toggle variant="reaction" pressed={onlyPinned} onPressedChange={setOnlyPinned}>
                <Icon name="push-pin" size="sm" /> Pinned
              </Toggle>
              <div className="ut-input-group" style={{ flex: "1 1 9rem", minWidth: 0, maxWidth: 175 }}>
                <span className="ut-input-adornment" aria-hidden="true">
                  <Icon name="magnifying-glass" size="sm" />
                </span>
                <SearchInput
                  type="text"
                  key={activeChannelId}
                  value={searchQuery}
                  onValueChange={setSearchQuery}
                  placeholder="Search channel..."
                  aria-label="Search messages in channel"
                  style={{ fontSize: "var(--ut-type-caption)" }}
                />
              </div>
            </div>
          </header>

          {/* Scrollable Message Stream */}
          <div className="ut-scroll-body">
            <div style={{ padding: "14px 4px 12px", display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "4px 16px 8px" }}>
                <span style={{ flex: 1, height: 1, background: "var(--ut-border)" }} />
                <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                  TODAY
                </span>
                <span style={{ flex: 1, height: 1, background: "var(--ut-border)" }} />
              </div>

              {visibleMessages.length === 0 ? (
                <div className="ut-empty-state" style={{ margin: "16px" }}>
                  <strong className="ut-display">No matching messages</strong>
                  <span className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
                    Clear the search or pinned filter to see the full channel feed.
                  </span>
                </div>
              ) : (
                visibleMessages.map((msg, idx) => {
                  const author = MEMBERS[msg.authorId] ?? MEMBERS.mika;
                  const prev = visibleMessages[idx - 1];
                  const compact = prev && prev.authorId === msg.authorId && !msg.pinned;

                  return (
                    <article key={msg.id} className="ut-msg-row" style={{ paddingTop: compact ? 3 : 8 }}>
                      {/* Floating Hover Action Toolbar */}
                      <div className="ut-msg-actions" role="toolbar" aria-label="Message actions">
                        {QUICK_EMOJIS.slice(0, 2).map((emoji) => (
                          <button
                            key={emoji}
                            type="button"
                            className="ut-icon-btn"
                            data-variant="ghost"
                            aria-label={`React with ${emoji}`}
                            onClick={() => toggleReaction(msg.id, emoji)}
                            style={{ width: 26, height: 26, fontSize: "var(--ut-type-caption)" }}
                          >
                            {emoji}
                          </button>
                        ))}
                        <button
                          type="button"
                          className="ut-btn"
                          data-variant="ghost"
                          style={{
                            padding: "2px 7px",
                            fontSize: "var(--ut-type-caption)",
                            minHeight: "var(--ut-touch-target, 26px)",
                          }}
                          onClick={(event) => openThread(msg.id, event.currentTarget)}
                        >
                          Reply
                        </button>
                        <button
                          type="button"
                          className="ut-btn"
                          data-variant="ghost"
                          style={{
                            padding: "2px 7px",
                            fontSize: "var(--ut-type-caption)",
                            minHeight: "var(--ut-touch-target, 26px)",
                          }}
                          aria-pressed={Boolean(msg.pinned)}
                          onClick={() => togglePin(msg.id)}
                        >
                          <Icon name="push-pin" size="sm" selected={Boolean(msg.pinned)} /> Pin
                        </button>
                      </div>

                      {/* Avatar or Compact Gutter */}
                      {compact ? (
                        <div style={{ width: 34, flex: "none" }} aria-hidden="true" />
                      ) : (
                        <span className="ut-avatar" data-tone={author.tone}>
                          {author.initials}
                          <span className="ut-avatar-status" data-status={author.status} />
                        </span>
                      )}

                      {/* Message Content */}
                      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 5 }}>
                        {!compact && (
                          <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
                            <strong style={{ fontSize: "var(--ut-type-body)" }}>{author.name}</strong>
                            <span
                              className="ut-tag"
                              style={{ fontSize: "var(--ut-type-caption)", padding: "0 6px" }}
                            >
                              {author.role}
                            </span>
                            <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                              {msg.time}
                            </span>
                            {msg.pinned && (
                              <span
                                className="ut-mono ut-muted"
                                style={{
                                  fontSize: "var(--ut-type-caption)",
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 3,
                                }}
                              >
                                <Icon name="push-pin" size="sm" selected /> Pinned
                              </span>
                            )}
                          </div>
                        )}

                        <p
                          style={{
                            margin: 0,
                            fontSize: "var(--ut-type-body)",
                            lineHeight: 1.55,
                            color: "var(--ut-text)",
                          }}
                        >
                          {msg.text}
                        </p>

                        {msg.code && <CodeBlock code={msg.code} lang="css" compact />}

                        {msg.card && (
                          <div
                            style={{
                              borderLeft: "3px solid var(--ut-accent)",
                              padding: "8px 12px",
                              borderRadius: "0 var(--ut-radius-sm) var(--ut-radius-sm) 0",
                              background: "var(--ut-surface-sunken)",
                              borderTop: "1px solid var(--ut-border)",
                              borderRight: "1px solid var(--ut-border)",
                              borderBottom: "1px solid var(--ut-border)",
                              display: "flex",
                              flexDirection: "column",
                              gap: 2,
                              maxWidth: 520,
                            }}
                          >
                            <span
                              className="ut-mono"
                              style={{ fontSize: "var(--ut-type-caption)", color: "var(--ut-accent)" }}
                            >
                              {msg.card.badge}
                            </span>
                            <strong style={{ fontSize: "var(--ut-type-label)" }}>{msg.card.title}</strong>
                            <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                              {msg.card.subtitle}
                            </span>
                          </div>
                        )}

                        {/* Reactions + Thread Reply Trigger */}
                        {(msg.reactions.length > 0 || msg.replies.length > 0) && (
                          <div className="site-row" style={{ gap: 6, paddingTop: 2 }}>
                            {msg.reactions.map((r) => (
                              <button
                                key={r.emoji}
                                type="button"
                                className="ut-reaction"
                                aria-pressed={Boolean(r.active)}
                                onClick={() => toggleReaction(msg.id, r.emoji)}
                              >
                                <span>{r.emoji}</span>
                                <span>{r.count}</span>
                              </button>
                            ))}
                            {msg.replies.length > 0 && (
                              <button
                                type="button"
                                className="ut-btn"
                                data-variant="ghost"
                                onClick={(event) => openThread(msg.id, event.currentTarget)}
                                style={{
                                  minHeight: "var(--ut-touch-target, 24px)",
                                  color: "var(--ut-accent)",
                                  fontSize: "var(--ut-type-caption)",
                                  fontWeight: 600,
                                  padding: "2px 8px",
                                }}
                              >
                                {msg.replies.length} {msg.replies.length === 1 ? "reply" : "replies"} →
                              </button>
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

          {/* Channel Composer */}
          <div className="ut-scroll-footer" style={{ padding: "8px 16px 14px" }}>
            <div
              role="status"
              className="ut-mono ut-muted"
              style={{ fontSize: "var(--ut-type-caption)", minHeight: "1lh", marginBottom: 6 }}
            >
              {typingAuthor && `${typingAuthor} is typing…`}
            </div>
            <form
              className="ut-composer"
              onSubmit={(e) => {
                e.preventDefault();
                sendChannelMessage();
              }}
            >
              <ComposerInput
                className="ut-composer-input"
                rows={1}
                ref={composerInput}
                key={activeChannelId}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={
                  activeChannel.kind === "channel"
                    ? `Message #${activeChannel.name}`
                    : `Message ${activeChannel.name}`
                }
                aria-label={`Message ${activeChannel.name}`}
              />
              <div className="ut-composer-bar">
                <div className="site-row" style={{ gap: 4 }}>
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="ut-reaction"
                      onClick={() => insertComposerText(composerInput.current, emoji, setDraft)}
                      aria-label={`Insert ${emoji}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
                <Button variant="primary" type="submit" disabled={!draft.trim()}>
                  Send <Icon name="paper-plane-tilt" size="sm" />
                </Button>
              </div>
            </form>
          </div>
        </section>

        {/* Right Thread Split Panel */}
        {activeThreadMsg && (
          <aside
            data-scroll-boundary="contain"
            ref={thread.viewportRef}
            className="tpl-team-thread"
            aria-label="Message thread"
            onKeyDown={(event) => {
              if (event.key === "Escape" && !event.defaultPrevented && !isComposingKey(event.nativeEvent))
                closeThread();
            }}
          >
            <header
              className="ut-scroll-header"
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "10px 14px",
              }}
            >
              <div>
                <strong className="ut-display" style={{ fontSize: "var(--ut-type-body)" }}>
                  Thread
                </strong>
                <span
                  className="ut-mono ut-muted"
                  style={{ fontSize: "var(--ut-type-caption)", marginLeft: 8 }}
                >
                  #{activeChannel.name}
                </span>
              </div>
              <button
                type="button"
                className="ut-icon-btn"
                data-variant="ghost"
                aria-label="Close thread"
                ref={threadClose}
                onClick={closeThread}
              >
                <Icon name="x" size="sm" />
              </button>
            </header>

            <div className="ut-scroll-body">
              <div style={{ padding: 14, display: "flex", flexDirection: "column", gap: 14 }}>
                {/* Parent Message */}
                {(() => {
                  const parentAuthor = MEMBERS[activeThreadMsg.authorId] ?? MEMBERS.mika;
                  return (
                    <div
                      style={{
                        display: "flex",
                        gap: 10,
                        paddingBottom: 12,
                        borderBottom: "1px solid var(--ut-border)",
                      }}
                    >
                      <span className="ut-avatar" data-size="sm" data-tone={parentAuthor.tone}>
                        {parentAuthor.initials}
                      </span>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                          <strong style={{ fontSize: "var(--ut-type-label)" }}>{parentAuthor.name}</strong>
                          <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                            {activeThreadMsg.time}
                          </span>
                        </div>
                        <p style={{ margin: 0, fontSize: "var(--ut-type-label)", lineHeight: 1.5 }}>
                          {activeThreadMsg.text}
                        </p>
                      </div>
                    </div>
                  );
                })()}

                {/* Thread Replies */}
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                    {activeThreadMsg.replies.length}{" "}
                    {activeThreadMsg.replies.length === 1 ? "REPLY" : "REPLIES"}
                  </span>
                  {activeThreadMsg.replies.map((rep) => {
                    const repAuthor = MEMBERS[rep.authorId] ?? MEMBERS.mika;
                    return (
                      <div key={rep.id} style={{ display: "flex", gap: 10 }}>
                        <span className="ut-avatar" data-size="sm" data-tone={repAuthor.tone}>
                          {repAuthor.initials}
                        </span>
                        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                          <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
                            <strong style={{ fontSize: "var(--ut-type-label)" }}>{repAuthor.name}</strong>
                            <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                              {rep.time}
                            </span>
                          </div>
                          <p style={{ margin: 0, fontSize: "var(--ut-type-label)", lineHeight: 1.5 }}>
                            {rep.text}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <form
              className="ut-scroll-footer"
              style={{ padding: 12 }}
              onSubmit={(e) => {
                e.preventDefault();
                sendThreadReply();
              }}
            >
              <div className="ut-composer" data-compact="">
                <ComposerInput
                  className="ut-composer-input"
                  rows={2}
                  key={threadKey}
                  value={threadDraft}
                  onChange={(e) => setThreadDraft(e.target.value)}
                  placeholder="Reply in thread…"
                  aria-label="Reply in thread"
                  style={{ fontSize: "var(--ut-type-label)", minHeight: "var(--ut-touch-target, 34px)" }}
                />
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <Button variant="primary" type="submit" disabled={!threadDraft.trim()}>
                    Reply
                  </Button>
                </div>
              </div>
            </form>
          </aside>
        )}
      </SidebarShell>
    </div>
  );
}
