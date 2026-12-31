import React, { useState } from "react";
import {
  useActionFeedback,
  InlineFeedback,
  Swap,
  Accordion,
  Button,
  Card,
  Dialog,
  Icon,
  Input,
  SegmentedControl,
  Sparkline,
} from "utsuri";

const PLANS = [
  {
    id: "indie",
    name: "Craft",
    monthly: 0,
    annual: 0,
    tagline: "For personal portfolios, docs, and side projects.",
    features: [
      "React components and themes",
      "16 built-in .itermcolors presets",
      "Apache-2.0 commercial use",
    ],
    cta: "Start Free",
    featured: false,
  },
  {
    id: "studio",
    name: "Studio",
    monthly: 29,
    annual: 22,
    tagline: "For product teams shipping React applications.",
    features: [
      "React 19 with Base UI",
      "WebGL2 Studio Specular + FLIP suite",
      "Priority WCAG & CJK IME audit",
    ],
    cta: "Launch Studio Trial",
    featured: true,
  },
  {
    id: "atelier",
    name: "Atelier",
    monthly: 96,
    annual: 78,
    tagline: "Custom brand .itermcolors pipeline and dedicated support.",
    features: [
      "Custom OKLCH brand token architecture",
      "Shadow DOM micro-frontend integration",
      "Dedicated Slack channel & SLA",
    ],
    cta: "Book Architecture Call",
    featured: false,
  },
] as const;

export function MarketingTemplate() {
  const tour = useActionFeedback();
  const subscription = useActionFeedback();
  const [trial, setTrial] = useState<{ plan: string; entry: string; billing: string } | null>(null);
  const [entry, setEntry] = useState("hero");
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");
  const [email, setEmail] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 40 }}>
      {/* Hero */}
      <section className="ut-card tpl-marketing-hero">
        <div
          style={{ display: "flex", flexDirection: "column", gap: 18, alignItems: "flex-start", minWidth: 0 }}
        >
          <div className="site-row" style={{ gap: 8 }}>
            <span className="ut-badge" data-tone="accent">
              Template · Marketing Landing
            </span>
            <span className="ut-tag">Live Theme Synced</span>
          </div>
          <h1
            className="ut-display"
            style={{ fontSize: "clamp(2rem, 4.4vw, 3.2rem)", lineHeight: 1.12, maxWidth: "18ch", margin: 0 }}
          >
            Interfaces that feel like precision optics, not neon billboards.
          </h1>
          <p className="ut-muted" style={{ fontSize: "1.05rem", maxWidth: "56ch", margin: 0 }}>
            <strong>Utsuri Studio</strong> is a fictional SaaS product landing page built 100% with Utsuri
            primitives. Try switching between Gruvbox, Everforest, Catppuccin, or Kanagawa in the header —
            every card, pricing badge, and sparkline adapts instantaneously.
          </p>
          <div className="site-row" style={{ paddingTop: 4 }}>
            <Button
              variant="primary"
              onClick={() => {
                setEntry("hero");
                setSelectedPlan("Studio");
              }}
            >
              Start 14-Day Free Trial
            </Button>
            <Button
              onClick={() => {
                const openStudioEvent = new CustomEvent("utsuri:open-studio", { cancelable: true });
                if (window.dispatchEvent(openStudioEvent)) {
                  tour.report("Use the theme switcher in the top navigation.");
                }
              }}
            >
              <Icon name="sparkle" size="sm" /> Try Theme Switcher
            </Button>
          </div>
          {tour.feedback}
          <InlineFeedback>
            {trial?.entry === "hero" ? `Activated the ${trial.plan} demo trial (${trial.billing}).` : ""}
          </InlineFeedback>
        </div>

        <aside
          aria-label="Live theme surface summary"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 14,
            padding: 18,
            borderRadius: "var(--ut-radius-md)",
            background: "var(--ut-surface-sunken)",
            border: "1px solid var(--ut-border)",
            minWidth: 0,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
              ACTIVE SURFACE TOKENS
            </span>
            <span className="ut-badge" data-tone="success">
              WCAG &ge; 4.5:1
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
            {[
              { label: "Accent", color: "var(--ut-accent)", fg: "var(--ut-on-accent)" },
              { label: "Success", color: "var(--ut-success)", fg: "var(--ut-on-success)" },
              { label: "Warning", color: "var(--ut-warning)", fg: "var(--ut-on-warning)" },
            ].map((swatch) => (
              <div
                key={swatch.label}
                style={{
                  padding: "10px 8px",
                  borderRadius: "var(--ut-radius-sm)",
                  background: swatch.color,
                  color: swatch.fg,
                  border: "1px solid var(--ut-border)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 2,
                }}
              >
                <span className="ut-mono" style={{ fontSize: "var(--ut-type-caption)", fontWeight: 600 }}>
                  {swatch.label}
                </span>
              </div>
            ))}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
              gap: 10,
              paddingTop: 4,
              borderTop: "1px solid var(--ut-border)",
            }}
          >
            <div>
              <div className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                Idle GPU draw
              </div>
              <strong className="ut-mono" style={{ fontSize: "var(--ut-type-title)" }}>
                0 FPS
              </strong>
            </div>
            <div>
              <div className="ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                Built-in presets
              </div>
              <strong className="ut-mono" style={{ fontSize: "var(--ut-type-title)" }}>
                16 OKLCH
              </strong>
            </div>
          </div>

          <p className="ut-muted" style={{ fontSize: "var(--ut-type-caption)", margin: 0 }}>
            Every surface, hairline border, and semantic fill on this page derives live from your active{" "}
            <code>.itermcolors</code> palette.
          </p>
        </aside>
      </section>

      {/* Bento Feature Grid */}
      <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <h2 className="ut-display" style={{ fontSize: "1.45rem", margin: 0 }}>
          Why design engineers switch to Utsuri Studio
        </h2>
        <div
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}
        >
          <Card>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <span className="ut-badge" data-tone="success">
                99.98% uptime
              </span>
              <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                p50 11ms
              </span>
            </div>
            <strong className="ut-display" style={{ fontSize: "1.08rem" }}>
              Zero-FOUC Edge Themes
            </strong>
            <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)", margin: "6px 0 12px" }}>
              Hydrates user polarity and custom .itermcolors slots synchronously before the browser paints
              frame one.
            </p>
            <Sparkline
              data={[16, 15, 14, 15, 13, 12, 11, 12, 11, 10]}
              tone="success"
              width={240}
              height={44}
            />
          </Card>

          <Card>
            <span className="ut-badge" data-tone="accent">
              WCAG &ge; 4.5:1
            </span>
            <h3 className="ut-display" style={{ fontSize: "1.08rem", margin: "10px 0 6px" }}>
              Mathematically Legible
            </h3>
            <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)", margin: 0 }}>
              OKLCH luminance solving guarantees accessible contrast even when customers upload quirky custom
              palettes.
            </p>
          </Card>

          <Card>
            <span className="ut-badge">0 FPS Idle</span>
            <h3 className="ut-display" style={{ fontSize: "1.08rem", margin: "10px 0 6px" }}>
              Battery-Safe Micro-Optics
            </h3>
            <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)", margin: 0 }}>
              One shared WebGL2 canvas wakes only during pointer hover or morph transitions, sleeping at 0%
              GPU otherwise.
            </p>
          </Card>
        </div>
      </section>

      {/* Pricing Section */}
      <section style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div
          className="site-row"
          style={{ justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap" }}
        >
          <div>
            <h2 className="ut-display" style={{ fontSize: "1.45rem", margin: 0 }}>
              Simple, Honest Pricing
            </h2>
            <p className="ut-muted" style={{ fontSize: "var(--ut-type-body)", marginTop: 4 }}>
              Switch billing cadence to watch prices update with tabular-nums alignment.
            </p>
          </div>
          <div style={{ width: 240 }}>
            <SegmentedControl<"monthly" | "annual">
              aria-label="Billing period"
              value={billing}
              onValueChange={setBilling}
              options={[
                { value: "monthly", label: "Monthly" },
                { value: "annual", label: "Annual (-24%)" },
              ]}
            />
          </div>
        </div>

        <div
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 14 }}
        >
          {PLANS.map((plan) => {
            const prices = { annual: `$${plan.annual}`, monthly: `$${plan.monthly}` };
            return (
              <Card key={plan.id}>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    height: "100%",
                    justifyContent: "space-between",
                  }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong className="ut-display" style={{ fontSize: "1.15rem" }}>
                        {plan.name}
                      </strong>
                      {plan.featured && (
                        <span className="ut-badge" data-tone="accent">
                          Most Popular
                        </span>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                      <span
                        className="ut-mono"
                        style={{ fontSize: "2rem", fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
                      >
                        <Swap stateKey={billing} labels={prices} />
                      </span>
                      <span className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
                        / seat / mo
                      </span>
                    </div>
                    <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)", margin: 0 }}>
                      {plan.tagline}
                    </p>
                    <ul
                      style={{
                        margin: "6px 0 0",
                        paddingLeft: 18,
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                        fontSize: "var(--ut-type-label)",
                      }}
                    >
                      {plan.features.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                  </div>
                  <Button
                    variant={plan.featured ? "primary" : "default"}
                    onClick={() => {
                      setEntry(plan.name);
                      setSelectedPlan(plan.name);
                    }}
                    style={{ width: "100%" }}
                  >
                    {plan.cta}
                  </Button>
                  <InlineFeedback reserve={[`Activated the ${plan.name} demo trial (monthly).`]}>
                    {trial?.entry === plan.name
                      ? `Activated the ${trial.plan} demo trial (${trial.billing}).`
                      : ""}
                  </InlineFeedback>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* Flush FAQ + Newsletter */}
      <section
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: 24,
          alignItems: "start",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <h2 className="ut-display" style={{ fontSize: "1.3rem", margin: 0 }}>
            Common Questions
          </h2>
          <Accordion
            variant="flush"
            defaultValue={["q1"]}
            items={[
              {
                value: "q1",
                title: "Can we use our existing terminal .itermcolors palette?",
                content:
                  "Yes — upload any .itermcolors XML in the Theme Studio and Utsuri derives all 12 neutral steps and semantic accents automatically.",
              },
              {
                value: "q2",
                title: "Does this work in Astro, Next.js, and Vite?",
                content: "Yes. Load the stylesheet once and use React 19 for interactive components.",
              },
              {
                value: "q3",
                title: "Are there any GPL or proprietary dependencies?",
                content: "Never. Every dependency is audited for Apache-2.0, MIT, BSD, or ISC purity.",
              },
            ]}
          />
        </div>

        <Card>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <span className="ut-badge" data-tone="accent" style={{ alignSelf: "flex-start" }}>
              Release Dispatch
            </span>
            <h3 className="ut-display" style={{ fontSize: "1.15rem", margin: 0 }}>
              Monthly craft notes, zero spam.
            </h3>
            <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)", margin: 0 }}>
              Get notified when new OKLCH presets, WebGL shaders, or React components ship.
            </p>
            <form
              className="ut-toolbar"
              onSubmit={(e) => {
                e.preventDefault();
                if (!email.includes("@")) {
                  subscription.report("Enter a valid email address.", true);
                  return;
                }
                subscription.report(`Subscribed ${email} to Utsuri Dispatch.`);
                setEmail("");
              }}
            >
              <div style={{ flex: 1 }}>
                <Input
                  type="email"
                  aria-invalid={subscription.phase === "error"}
                  aria-describedby="subscription-status"
                  value={email}
                  onChange={(e) => {
                    subscription.clear();
                    setEmail(e.target.value);
                  }}
                  placeholder="design-eng@studio.dev"
                  aria-label="Email address"
                />
              </div>
              <Button type="submit" variant="primary">
                Join
              </Button>
            </form>
            <div id="subscription-status">{subscription.feedback}</div>
          </div>
        </Card>
      </section>

      <Dialog
        open={selectedPlan !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedPlan(null);
        }}
        title={`Start ${selectedPlan ?? ""} Plan`}
        description={`Demo checkout dialog for the ${selectedPlan ?? ""} (${billing}) tier. Notice the Origin-Biased FLIP entrance and Cancel-first keyboard safety.`}
        cancelLabel="Cancel"
        confirmLabel="Confirm Demo Trial"
        confirmVariant="primary"
        onConfirm={() => selectedPlan && setTrial({ plan: selectedPlan, entry, billing })}
      />
    </div>
  );
}
