import { sitePath } from "../lib/sitePath";
import { HOUSE_ICON_FILL, HOUSE_ICON_REGULAR } from "../lib/homeIcon";
import { revealCurrent } from "../lib/navigationPosition";
import React, { useState } from "react";
import { Drawer, Icon } from "utsuri";
import { CATEGORY_LABELS, getComponentsByCategory, type ComponentCategory } from "../data/components";

const CATEGORIES: ComponentCategory[] = ["general", "navigation", "data-entry", "data-display", "feedback"];

export function MobileNavDrawer({ current, currentSlug }: { current?: string; currentSlug?: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="site-mobile-nav-wrap">
      <Drawer
        open={open}
        onOpenChange={setOpen}
        side="left"
        trigger={<Icon name="list" size="lg" />}
        triggerClassName="ut-icon-btn"
        triggerAriaLabel="Open navigation menu"
        title="Navigation"
      >
        <nav ref={revealCurrent} className="ut-nav" aria-label="Mobile documentation navigation">
          <div className="ut-nav-group">
            <span className="ut-nav-heading">Getting Started</span>
            <a
              className="ut-nav-link"
              href={sitePath("/")}
              aria-current={current === "home" ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <span className="site-nav-label">
                <svg
                  className="ut-icon"
                  data-size="sm"
                  viewBox="0 0 256 256"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d={current === "home" ? HOUSE_ICON_FILL : HOUSE_ICON_REGULAR} />
                </svg>{" "}
                Home
              </span>
            </a>
            <a
              className="ut-nav-link"
              href={sitePath("/overview")}
              aria-current={current === "overview" ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <span className="site-nav-label">
                <Icon name="book-open" size="sm" selected={current === "overview"} /> Overview
              </span>
            </a>
            <a
              className="ut-nav-link"
              href={sitePath("/why-utsuri")}
              aria-current={current === "why-utsuri" ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <span className="site-nav-label">
                <Icon name="sparkle" size="sm" selected={current === "why-utsuri"} /> Why Utsuri
              </span>
            </a>
            <a
              className="ut-nav-link"
              href={sitePath("/templates")}
              aria-current={current === "templates" ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <span className="site-nav-label">
                <Icon name="palette" size="sm" selected={current === "templates"} /> Live Templates
              </span>
            </a>
            <a
              className="ut-nav-link"
              href={sitePath("/components")}
              aria-current={current === "components" ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <span className="site-nav-label">
                <Icon name="squares-four" size="sm" selected={current === "components"} /> All Components
              </span>
            </a>
          </div>

          <div className="ut-nav-group">
            <span className="ut-nav-heading">Foundations</span>
            <a
              className="ut-nav-link"
              href={sitePath("/foundations")}
              aria-current={current === "foundations" ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Icon name="sliders-horizontal" size="sm" selected={current === "foundations"} /> Typography
                &amp; Geometry
              </span>
            </a>
            <a
              className="ut-nav-link"
              href={sitePath("/tokens")}
              aria-current={current === "tokens" ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Icon name="swatches" size="sm" selected={current === "tokens"} /> Color &amp; Tokens
              </span>
            </a>
            <a
              className="ut-nav-link"
              href={sitePath("/resilience")}
              aria-current={current === "resilience" ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <Icon name="shield-check" size="sm" selected={current === "resilience"} /> Resilience &amp;
                A11y
              </span>
            </a>
          </div>

          {CATEGORIES.map((cat) => {
            const items = getComponentsByCategory(cat);
            const isOpen = current === `components-${cat}` || items.some((doc) => doc.slug === currentSlug);
            return (
              <details key={cat} className="ut-nav-details" open={isOpen}>
                <summary className="ut-nav-summary">
                  <span className="ut-nav-chevron" aria-hidden="true">
                    <Icon name="caret-right" size="sm" />
                  </span>
                  <span>{CATEGORY_LABELS[cat]}</span>
                  <span className="ut-nav-count">{items.length}</span>
                </summary>
                <div className="ut-nav-list">
                  <a
                    className="ut-nav-link"
                    href={sitePath(`/components/${cat}`)}
                    aria-current={current === `components-${cat}` ? "page" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    Category Overview
                  </a>
                  {items.map((doc) => (
                    <a
                      key={doc.slug}
                      className="ut-nav-link"
                      href={sitePath(`/components/${doc.slug}`)}
                      aria-current={currentSlug === doc.slug ? "page" : undefined}
                      onClick={() => setOpen(false)}
                    >
                      {doc.name}
                    </a>
                  ))}
                </div>
              </details>
            );
          })}
        </nav>
      </Drawer>
    </div>
  );
}
