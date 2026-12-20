import React, { useEffect, useMemo, useRef, useState } from "react";
import { computeSafeTriangle, isPointInTriangle, type Point2D, type Triangle2D } from "utsuri/optics";
import {
  SearchInput,
  DropdownMenu,
  MenuItemContent,
  useActionFeedback,
  Icon,
  Switch,
  VirtualList,
} from "utsuri";

const FIVE_THOUSAND_COMMANDS = Array.from({ length: 5000 }, (_, i) => ({
  id: `cmd-${i + 1}`,
  label: `Action #${String(i + 1).padStart(4, "0")} — ${
    i % 4 === 0
      ? "Apply OKLCH Preset"
      : i % 4 === 1
        ? "Export .itermcolors"
        : i % 4 === 2
          ? "Inspect Contrast"
          : "Toggle Optics Slot"
  }`,
  group: i % 4 === 0 ? "Theme" : i % 4 === 1 ? "Export" : i % 4 === 2 ? "A11y" : "Optics",
}));

interface SubmenuItem {
  id: string;
  label: string;
  icon: "swatches" | "download-simple" | "copy" | "gear-six" | "trash" | "sparkle";
  tone?: "danger";
  children?: ReadonlyArray<{ id: string; label: string; shortcut?: string }>;
}

const NESTED_ITEMS: readonly SubmenuItem[] = [
  {
    id: "export",
    label: "Export Theme",
    icon: "download-simple",
    children: [
      { id: "iterm", label: "iTerm2 (.itermcolors)", shortcut: "⌘E" },
      { id: "css", label: "CSS Custom Properties", shortcut: "⌘⇧C" },
      { id: "ghostty", label: "Ghostty Config" },
      { id: "alacritty", label: "Alacritty TOML" },
      { id: "json", label: "W3C Design Tokens JSON" },
    ],
  },
  {
    id: "presets",
    label: "Switch Pair Preset",
    icon: "swatches",
    children: [
      { id: "default", label: "Utsuri Default (Gruvbox / Rosé Pine Dawn)" },
      { id: "catppuccin", label: "Catppuccin (Mocha / Latte)" },
      { id: "solarized", label: "Solarized (Dark / Light)" },
      { id: "tokyo", label: "Tokyo Night (Dark / Day)" },
    ],
  },
  { id: "copy", label: "Duplicate Preset", icon: "copy" },
  { id: "prefs", label: "Workspace Preferences", icon: "gear-six" },
  { id: "delete", label: "Delete Custom Theme", icon: "trash", tone: "danger" },
];

export function DropdownMenuShowcase() {
  const reset = useActionFeedback();
  const menu = useActionFeedback();
  const command = useActionFeedback();
  const { copy, message: status, report: setStatus } = useActionFeedback();

  // Tier 2: Grouped checkboxes
  const [showGrid, setShowGrid] = useState(true);
  const [autoSave, setAutoSave] = useState(true);

  // Tier 3: Multi-level submenu + Safe Triangle state
  const [safeTriangleEnabled, setSafeTriangleEnabled] = useState(true);
  const [showTriangleOverlay, setShowTriangleOverlay] = useState(true);
  const [openSubId, setOpenSubId] = useState<string | null>("export");
  const [triangle, setTriangle] = useState<Triangle2D | null>(null);
  const [pointerInSafeZone, setPointerInSafeZone] = useState(false);
  const [labStatus, setLabStatus] = useState(
    "Hover Export Theme ▸, then sweep diagonally toward the submenu.",
  );

  const stageRef = useRef<HTMLDivElement>(null);
  const parentMenuRef = useRef<HTMLDivElement>(null);
  const submenuRef = useRef<HTMLDivElement>(null);
  const anchorPointRef = useRef<Point2D | null>(null);
  const lastPtRef = useRef<Point2D | null>(null);
  const dwellTimerRef = useRef<number | null>(null);

  const clearDwell = () => {
    if (dwellTimerRef.current !== null) {
      window.clearTimeout(dwellTimerRef.current);
      dwellTimerRef.current = null;
    }
  };

  useEffect(() => clearDwell, []);

  // Tier 4: Virtualized 5,000-item menu
  const [virtOpen, setVirtOpen] = useState(false);
  const [virtQuery, setVirtQuery] = useState("");

  const filteredCommands = useMemo(() => {
    const q = virtQuery.trim().toLowerCase();
    if (!q) return FIVE_THOUSAND_COMMANDS;
    return FIVE_THOUSAND_COMMANDS.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q),
    );
  }, [virtQuery]);

  const activeParent = NESTED_ITEMS.find((i) => i.id === openSubId);

  function toStagePoint(clientX: number, clientY: number): Point2D {
    const stageRect = stageRef.current?.getBoundingClientRect();
    if (!stageRect) return { x: clientX, y: clientY };
    return { x: clientX - stageRect.left, y: clientY - stageRect.top };
  }

  function getSubmenuRect() {
    if (!submenuRef.current || !stageRef.current) return null;
    const stageRect = stageRef.current.getBoundingClientRect();
    const subRectRaw = submenuRef.current.getBoundingClientRect();
    return {
      left: subRectRaw.left - stageRect.left,
      right: subRectRaw.right - stageRect.left,
      top: subRectRaw.top - stageRect.top,
      bottom: subRectRaw.bottom - stageRect.top,
    };
  }

  function commitParentItem(item: SubmenuItem, pt: Point2D, reason?: string) {
    clearDwell();
    setPointerInSafeZone(false);
    anchorPointRef.current = pt;

    if (item.children) {
      setOpenSubId(item.id);
      if (reason) setLabStatus(reason);
      requestAnimationFrame(() => {
        const subRect = getSubmenuRect();
        if (subRect) setTriangle(computeSafeTriangle(pt, subRect, 8));
      });
    } else {
      setOpenSubId(null);
      setTriangle(null);
      if (reason) setLabStatus(reason);
    }
  }

  function handleParentPointerMove(e: React.PointerEvent, item: SubmenuItem) {
    const pt = toStagePoint(e.clientX, e.clientY);
    const prev = lastPtRef.current;
    const dx = prev ? pt.x - prev.x : 0;
    lastPtRef.current = pt;

    if (openSubId && openSubId !== item.id) {
      if (safeTriangleEnabled) {
        const subRect = getSubmenuRect();
        if (subRect) {
          const anchor = anchorPointRef.current ?? pt;
          const tri = computeSafeTriangle(anchor, subRect, 8);
          setTriangle(tri);

          if (isPointInTriangle(pt, tri) && dx >= -1.5) {
            setPointerInSafeZone(true);
            setLabStatus(`Protected · inside corridor (holding ${activeParent?.label ?? "submenu"})`);
            clearDwell();
            dwellTimerRef.current = window.setTimeout(() => {
              commitParentItem(item, pt, `Dwell expired (250ms) · switched to ${item.label}`);
            }, 250);
            return;
          }
          commitParentItem(item, pt, `Exited corridor · switched to ${item.label}`);
          return;
        }
      } else {
        commitParentItem(item, pt, `Safe Triangle OFF · instant switch to ${item.label}`);
        return;
      }
    }

    commitParentItem(item, pt, item.children ? `Aiming from ${item.label} ▸` : `Hovered ${item.label}`);
  }

  function handleStagePointerMove(e: React.PointerEvent) {
    if (!openSubId) return;
    const target = e.target as Node | null;
    if (parentMenuRef.current?.contains(target) || submenuRef.current?.contains(target)) {
      return;
    }
    const pt = toStagePoint(e.clientX, e.clientY);
    lastPtRef.current = pt;

    if (safeTriangleEnabled && triangle && isPointInTriangle(pt, triangle)) {
      setPointerInSafeZone(true);
      setLabStatus("Protected · crossing gap inside Safe Triangle");
      clearDwell();
      dwellTimerRef.current = window.setTimeout(() => {
        setOpenSubId(null);
        setTriangle(null);
        setPointerInSafeZone(false);
        setLabStatus("Dwell expired in gap · submenu closed");
      }, 250);
      return;
    }

    clearDwell();
    setOpenSubId(null);
    setTriangle(null);
    setPointerInSafeZone(false);
    setLabStatus("Exited Safe Triangle · submenu closed");
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1: Minimal Action Menu */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Minimal Menu
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Icons, Keyboard Shortcuts, FLIP Glide Highlight &amp; Danger Action
          </h3>
        </div>
        <div className="site-row">
          <DropdownMenu
            trigger={
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <span>Actions</span>
                <Icon name="caret-down" size="sm" />
              </span>
            }
            items={[
              {
                id: "copy",
                label: "Copy Token CSS",
                icon: <Icon name="copy" size="sm" />,
                shortcut: "⌘C",
                onSelect: () => void copy("var(--ut-link)"),
              },
              {
                id: "export",
                label: "Export .itermcolors",
                icon: <Icon name="download-simple" size="sm" />,
                shortcut: "⌘E",
                onSelect: () => setStatus("Exported .itermcolors"),
              },
              {
                id: "delete",
                label: "Delete Preset",
                icon: <Icon name="trash" size="sm" />,
                tone: "danger",
                separatorBefore: true,
                onSelect: () => setStatus("Requested delete"),
              },
            ]}
          />
          <output className="ut-mono ut-muted" style={{ fontSize: "0.82rem" }}>
            {status || "Select any menu action"}
          </output>
        </div>
      </section>

      {/* Tier 2: Grouped Menu with Section Labels & Checkable Items */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 2 · Groups &amp; Toggles
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Section Labels (<code>.ut-menu-group-label</code>) &amp; Checkable Preferences
          </h3>
        </div>
        <div
          className="ut-menu-content"
          style={{
            position: "static",
            width: "max-content",
            maxWidth: "min(100%, 22rem)",
            opacity: 1,
            transform: "none",
          }}
          role="menu"
          aria-label="Grouped preferences menu"
        >
          <div className="ut-menu-group-label">Workspace</div>
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={showGrid}
            className="ut-menu-item"
            style={{ border: 0, width: "100%", textAlign: "left" }}
            onClick={() => setShowGrid((v) => !v)}
          >
            <MenuItemContent label="Show Alignment Grid" active={showGrid} />
          </button>
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={autoSave}
            className="ut-menu-item"
            style={{ border: 0, width: "100%", textAlign: "left" }}
            onClick={() => setAutoSave((v) => !v)}
          >
            <MenuItemContent label="Auto-Save to utsuri-preferences" active={autoSave} />
          </button>
          <div className="ut-menu-separator" />
          <div className="ut-menu-group-label">Danger Zone</div>
          <button
            type="button"
            role="menuitem"
            className="ut-menu-item"
            data-tone="danger"
            style={{ border: 0, width: "100%", textAlign: "left" }}
            onClick={() => reset.report("Workspace settings reset.")}
          >
            <MenuItemContent icon={<Icon name="trash" size="sm" />} label="Reset Workspace" shortcut="⌘⌫" />
          </button>
        </div>
        {reset.feedback}
      </section>

      {/* Tier 3: Multi-Level Submenu + Interactive Safe Triangle Visualizer */}
      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div className="site-row" style={{ justifyContent: "space-between" }}>
          <div>
            <span className="ut-badge" data-tone="accent">
              Tier 3 · Multi-Level Submenu &amp; Safe Triangle
            </span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Move the pointer into a submenu
            </h3>
          </div>
          <div className="site-row" style={{ gap: 14 }}>
            <label className="site-row" style={{ gap: 6, fontSize: "0.84rem" }}>
              <Switch
                aria-label="Enable Safe Triangle"
                checked={safeTriangleEnabled}
                onCheckedChange={setSafeTriangleEnabled}
              />
              <span>Safe Triangle</span>
            </label>
            <label className="site-row" style={{ gap: 6, fontSize: "0.84rem" }}>
              <Switch
                aria-label="Visualize Safe Triangle Overlay"
                checked={showTriangleOverlay}
                onCheckedChange={setShowTriangleOverlay}
              />
              <span>Visualize Corridor</span>
            </label>
          </div>
        </div>

        <p className="ut-muted" style={{ fontSize: "0.84rem", margin: 0 }}>
          Hover <strong>Export Theme ▸</strong>, then move diagonally down-right across sibling items toward
          the submenu. With <strong>Safe Triangle</strong> enabled, the triangle from your pointer to the
          submenu's near corners keeps the submenu open instead of snapping shut.
        </p>

        <div
          ref={stageRef}
          data-safe-triangle-stage=""
          style={{
            position: "relative",
            padding: 18,
            borderRadius: "var(--ut-radius-md)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-canvas)",
            display: "flex",
            alignItems: "flex-start",
            gap: 10,
            minHeight: 245,
            overflow: "hidden",
          }}
          onPointerMove={handleStagePointerMove}
          onPointerLeave={() => {
            clearDwell();
            setOpenSubId(null);
            setPointerInSafeZone(false);
            setTriangle(null);
            lastPtRef.current = null;
            setLabStatus("Left stage · submenu closed");
          }}
        >
          {/* Parent Menu */}
          <div
            ref={parentMenuRef}
            className="ut-menu-content"
            style={{ position: "relative", zIndex: 2, width: 224, opacity: 1, transform: "none" }}
            role="menu"
            aria-label="Primary nested menu"
          >
            <div className="ut-menu-group-label">Theme Actions</div>
            {NESTED_ITEMS.map((item) => {
              const isOpen = openSubId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  aria-haspopup={item.children ? "menu" : undefined}
                  aria-expanded={item.children ? isOpen : undefined}
                  data-highlighted={isOpen ? "" : undefined}
                  data-tone={item.tone}
                  className="ut-menu-item"
                  style={{
                    border: 0,
                    width: "100%",
                    textAlign: "left",
                  }}
                  onPointerMove={(e) => handleParentPointerMove(e, item)}
                  onClick={() => {
                    if (item.children) {
                      setOpenSubId(item.id);
                    } else {
                      menu.report(`Executed: ${item.label}`);
                    }
                  }}
                >
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                    <Icon name={item.icon} size="sm" />
                    <span>{item.label}</span>
                  </span>
                  {item.children && <Icon name="caret-right" size="sm" />}
                </button>
              );
            })}
          </div>

          {/* Child Submenu */}
          {activeParent?.children && (
            <div
              key={activeParent.id}
              ref={submenuRef}
              data-submenu-panel=""
              data-side="right"
              className="ut-menu-content ut-menu-submenu"
              style={{
                position: "relative",
                zIndex: 2,
                width: 240,
                marginTop: openSubId === "presets" ? 36 : 0,
              }}
              role="menu"
              aria-label={activeParent.label}
              onPointerEnter={() => {
                clearDwell();
                setPointerInSafeZone(false);
                setTriangle(null);
                setLabStatus(`Reached ${activeParent.label} submenu safely`);
              }}
            >
              <div className="ut-menu-group-label">{activeParent.label}</div>
              {activeParent.children.map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  role="menuitem"
                  className="ut-menu-item"
                  style={{ border: 0, width: "100%", textAlign: "left" }}
                  onClick={() => setStatus(`Selected ${activeParent.label} → ${sub.label}`)}
                >
                  <span>{sub.label}</span>
                  {sub.shortcut && <span className="ut-menu-shortcut">{sub.shortcut}</span>}
                </button>
              ))}
            </div>
          )}

          {/* Live SVG Safe Triangle Corridor Visualizer */}
          {showTriangleOverlay && safeTriangleEnabled && triangle && activeParent?.children && (
            <svg
              data-safe-triangle-svg=""
              aria-hidden="true"
              style={{
                position: "absolute",
                inset: 0,
                width: "100%",
                height: "100%",
                pointerEvents: "none",
                zIndex: 5,
              }}
            >
              <polygon
                points={triangle.map((p) => `${p.x},${p.y}`).join(" ")}
                fill="var(--ut-accent)"
                fillOpacity={pointerInSafeZone ? 0.24 : 0.14}
                stroke="var(--ut-accent)"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              {triangle.map((p, idx) => (
                <circle key={idx} cx={p.x} cy={p.y} r={3.5} fill="var(--ut-accent)" />
              ))}
            </svg>
          )}

          <div
            className="ut-mono ut-muted"
            style={{
              position: "absolute",
              right: 12,
              bottom: 10,
              fontSize: "0.72rem",
              padding: "3px 8px",
              borderRadius: "var(--ut-radius-sm)",
              background: "var(--ut-surface-sunken)",
              border: "1px solid var(--ut-border)",
              pointerEvents: "none",
              zIndex: 4,
            }}
          >
            {labStatus}
          </div>
        </div>

        <div className="ut-muted" style={{ fontSize: "0.78rem", lineHeight: 1.55 }}>
          <strong>References:</strong> Ben Kamens (2013), <em>Breaking down Amazon's mega dropdown</em> (
          <code>jQuery-menu-aim</code>) · Accot &amp; Zhai (1997, CHI), <em>Steering Law</em> · Floating UI{" "}
          <code>safePolygon()</code> · macOS Menu Manager.
        </div>
        {menu.feedback}
      </section>

      {/* Tier 4: Virtualized Dropdown Menu (5,000 Items) */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 4 · Virtualized Menu (5,000 Items)
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            High-Scale Searchable Menu Powered by <code>VirtualList</code>
          </h3>
        </div>

        <div style={{ maxWidth: 360 }} data-virt-menu="">
          <button
            type="button"
            className="ut-btn"
            aria-expanded={virtOpen}
            aria-haspopup="menu"
            onClick={() => setVirtOpen((v) => !v)}
          >
            <span>Browse 5,000 Actions</span>
            <Icon name="caret-down" size="sm" />
          </button>

          {virtOpen && (
            <div
              className="ut-menu-content"
              style={{
                position: "static",
                marginTop: 6,
                width: "100%",
                opacity: 1,
                transform: "none",
                gap: 8,
              }}
            >
              <VirtualList
                header={
                  <SearchInput
                    type="search"
                    placeholder="Filter 5,000 actions (e.g. 2048)..."
                    aria-label="Filter 5,000 actions"
                    value={virtQuery}
                    onValueChange={setVirtQuery}
                    autoFocus
                  />
                }
                items={filteredCommands}
                height={196}
                estimateSize={36}
                renderItem={(cmd) => (
                  <button
                    type="button"
                    role="menuitem"
                    className="ut-menu-item"
                    style={{ border: 0, width: "100%", fontSize: "0.83rem", padding: "4px 6px" }}
                    onClick={() => {
                      command.report(`Ran: ${cmd.label}`);
                      setVirtOpen(false);
                    }}
                  >
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {cmd.label}
                    </span>
                    <span className="ut-badge">{cmd.group}</span>
                  </button>
                )}
              />
            </div>
          )}
        </div>
        {command.feedback}
      </section>
    </div>
  );
}
