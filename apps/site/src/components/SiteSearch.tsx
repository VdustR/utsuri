import { sitePath } from "../lib/sitePath";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { SearchInput, isComposingKey, shouldSkipShortcut, Icon } from "utsuri";
import { searchSite, type SearchEntry } from "../data/searchIndex";

export function SiteSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [modKey, setModKey] = useState("⌘K");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const listId = React.useId();
  const results = useMemo(() => searchSite(query), [query]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open) {
      if (!dlg.open) dlg.showModal();
      const frame = requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
      return () => cancelAnimationFrame(frame);
    } else if (dlg.open) {
      dlg.close();
    }
  }, [open]);

  useEffect(() => {
    if (
      typeof navigator !== "undefined" &&
      !/mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent)
    ) {
      setModKey("Ctrl K");
    }
  }, []);

  useEffect(() => {
    frameRef.current?.scrollTo({ top: 0 });
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shouldSkipShortcut(e) || e.altKey || e.shiftKey) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        // Let the dedicated /components/command-palette page demo keep its own ⌘K if user is on it
        if (window.location.pathname.startsWith(sitePath("/components/command-palette"))) return;
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const moveSelection = (step: number) => {
    if (!results.length) return;
    const index = (activeIndex + step + results.length) % results.length;
    setActiveIndex(index);
    dialogRef.current?.querySelectorAll('[role="option"]')[index]?.scrollIntoView({ block: "nearest" });
  };

  const navigate = (entry: SearchEntry) => {
    setOpen(false);
    setQuery("");
    window.location.href = entry.href;
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (
      e.defaultPrevented ||
      isComposingKey(e.nativeEvent) ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey
    )
      return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      moveSelection(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveSelection(-1);
    } else if (e.key === "Enter" && !e.repeat && results[activeIndex]) {
      e.preventDefault();
      navigate(results[activeIndex]);
    }
  };

  return (
    <>
      <button
        type="button"
        className="site-search-trigger"
        data-ut-optics="interactive"
        aria-label={`Search components, tokens... (${modKey})`}
        onClick={() => setOpen(true)}
      >
        <Icon name="magnifying-glass" size="sm" />
        <span className="site-search-placeholder">Search components, tokens...</span>
        <kbd className="site-search-kbd">{modKey}</kbd>
      </button>

      <dialog
        ref={dialogRef}
        className="ut-command-dialog site-search-dialog"
        aria-label="Site search"
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) setOpen(false);
        }}
      >
        <div ref={frameRef} className="ut-command">
          <div className="ut-scroll-header">
            <Icon name="magnifying-glass" size="sm" className="ut-muted" />
            <SearchInput
              ref={inputRef}
              type="text"
              className="ut-command-input site-search-input"
              value={query}
              onValueChange={setQuery}
              onKeyDown={handleInputKeyDown}
              placeholder="Search components, tokens, templates, concepts..."
              aria-label="Search Utsuri"
              role="combobox"
              aria-expanded={open && results.length > 0}
              aria-autocomplete="list"
              aria-controls={open && results.length ? listId : undefined}
              aria-activedescendant={open && results[activeIndex] ? `${listId}-${activeIndex}` : undefined}
            />
            <button
              type="button"
              className="ut-icon-btn"
              data-variant="ghost"
              aria-label="Clear search query"
              disabled={!query}
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              style={{ marginRight: 6, visibility: query ? "visible" : "hidden" }}
            >
              <Icon name="x" size="sm" />
            </button>
          </div>

          {open && (
            <div
              className="ut-command-list"
              id={listId}
              role={results.length ? "listbox" : undefined}
              aria-label={results.length ? "Search results" : undefined}
            >
              {results.length === 0 ? (
                <div className="ut-command-empty">
                  No matches for &ldquo;{query}&rdquo;. Try &ldquo;table&rdquo;, &ldquo;oklch&rdquo;,
                  &ldquo;store&rdquo;, or &ldquo;safe triangle&rdquo;.
                </div>
              ) : (
                results.map((entry, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      id={`${listId}-${idx}`}
                      tabIndex={-1}
                      role="option"
                      aria-selected={active}
                      data-highlighted={active ? "" : undefined}
                      className="ut-command-item"
                      style={{
                        width: "100%",
                        border: 0,
                        textAlign: "left",
                        alignItems: "flex-start",
                        padding: "9px 14px",
                      }}
                      onPointerMove={() => setActiveIndex(idx)}
                      onClick={() => navigate(entry)}
                    >
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: 2,
                          minInlineSize: 0,
                          flex: 1,
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <strong style={{ fontSize: "var(--ut-type-body)" }}>{entry.title}</strong>
                          <span
                            className="ut-tag"
                            style={{ fontSize: "var(--ut-type-caption)", padding: "1px 6px" }}
                          >
                            {entry.section}
                          </span>
                        </div>
                        <span
                          className="ut-muted"
                          style={{
                            fontSize: "var(--ut-type-caption)",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            maxWidth: "100%",
                          }}
                        >
                          {entry.summary}
                        </span>
                      </div>
                      <span className="ut-menu-shortcut" aria-hidden="true">
                        ↵
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "8px 14px",
              fontSize: "var(--ut-type-caption)",
            }}
            className="ut-mono ut-muted ut-scroll-footer"
          >
            <span>↑↓ Navigate · ↵ Open · Esc Close</span>
            <span role="status">
              {results.length} {results.length === 1 ? "result" : "results"}
            </span>
          </div>
        </div>
      </dialog>
    </>
  );
}
