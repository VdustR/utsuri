import React, { useMemo, useState } from "react";
import {
  SearchInput,
  useActionFeedback,
  useRemovalHistory,
  Button,
  Card,
  Dialog,
  Drawer,
  Icon,
  SegmentedControl,
  Select,
  Slider,
} from "utsuri";

interface Product {
  id: string;
  name: string;
  category: "desk" | "optics" | "paper";
  price: number;
  tag: string;
  rating: string;
  swatch: string;
  spec: string;
  description: string;
}

const PRODUCTS: Product[] = [
  {
    id: "brass-caps",
    name: "Utsuri CNC Brass Keycap Set",
    category: "desk",
    price: 128,
    tag: "Limited",
    rating: "4.9",
    swatch: "#d79921",
    spec: "Sandblasted C36000 brass · Cherry profile · 4-key accent kit",
    description: "Machined solid brass Esc and Arrow keys that develop a warm patina matching Gruvbox Amber.",
  },
  {
    id: "everforest-mat",
    name: "Everforest Linen Desk Mat",
    category: "desk",
    price: 54,
    tag: "Bestseller",
    rating: "4.8",
    swatch: "#6f8000",
    spec: "900 × 400mm · Natural Belgian flax weave · Stitched edge",
    description:
      "Warm parchment-toned desk surface woven for quiet acoustic damping and low-friction mouse glide.",
  },
  {
    id: "optical-loupe",
    name: "10× Achromatic Print Loupe",
    category: "optics",
    price: 92,
    tag: "Studio",
    rating: "5.0",
    swatch: "#2f7fa8",
    spec: "Triplet coated glass · Anodized aluminum barrel · 24mm field",
    description:
      "Inspect sub-pixel rendering, halftone dots, and paper grain with zero chromatic aberration.",
  },
  {
    id: "rotary-dial",
    name: "Magnetic USB-C Rotary Encoder",
    category: "desk",
    price: 145,
    tag: "New",
    rating: "4.9",
    swatch: "#458588",
    spec: "360° Hall-effect detent · Programmable QMK · Weighted steel base",
    description:
      "Scrub timelines, adjust OKLCH lightness, or control volume with silky 24-step haptic feedback.",
  },
  {
    id: "dot-grid",
    name: "Monospace Field Notebook (3-Pack)",
    category: "paper",
    price: 28,
    tag: "Paper",
    rating: "4.7",
    swatch: "#829181",
    spec: "Tomoe River 68gsm · 4mm isometric dot grid · Lay-flat Smyth sewn",
    description: "Fountain-pen friendly warm ivory sheets ruled on Utsuri's exact 4px/4mm structural rhythm.",
  },
  {
    id: "calibration-card",
    name: "OKLCH Neutral Gray Reference Deck",
    category: "optics",
    price: 38,
    tag: "Calibration",
    rating: "4.8",
    swatch: "#5c6a72",
    spec: "12-step matte spectrophotometric swatches · L* 0.15–0.96",
    description:
      "Physical 12-step neutral card set for evaluating monitor gamma and ambient studio lighting.",
  },
];

export function StoreTemplate() {
  const order = useActionFeedback();
  const [category, setCategory] = useState<"all" | "desk" | "optics" | "paper">("all");
  const [sortBy, setSortBy] = useState("featured");
  const [maxPrice, setMaxPrice] = useState(160);
  const [query, setQuery] = useState("");
  const history = useRemovalHistory();
  const [cart, setCart] = useState<Record<string, number>>({ "everforest-mat": 1 });
  const [cartOpen, setCartOpen] = useState(false);
  const [quickView, setQuickView] = useState<Product | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (p.price > maxPrice) return false;
      if (q && !`${p.name} ${p.spec} ${p.tag}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortBy === "price-asc") return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") return [...list].sort((a, b) => b.price - a.price);
    return list;
  }, [category, maxPrice, query, sortBy]);

  const cartItems = useMemo(
    () =>
      Object.entries(cart).map(([id, qty]) => ({
        product: PRODUCTS.find((p) => p.id === id)!,
        qty: history.removed.has(id) ? 0 : qty,
      })),
    [cart, history.removed],
  );
  const totalCount = cartItems.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.qty, 0);

  const addToCart = (p: Product) => {
    history.restore(p.id);
    setCart((prev) => ({ ...prev, [p.id]: history.removed.has(p.id) ? 1 : (prev[p.id] ?? 0) + 1 }));
    order.clear();
  };

  const updateQty = (id: string, delta: number) => {
    if (history.removed.has(id)) return history.restore(id);
    if (cart[id] === 1 && delta === -1) return history.remove([id]);
    setCart((prev) => ({ ...prev, [id]: Math.max(1, (prev[id] ?? 0) + delta) }));
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      {/* Storefront Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 16,
          flexWrap: "wrap",
        }}
      >
        <div>
          <span className="ut-badge" data-tone="accent">
            Template · E-Commerce Storefront
          </span>
          <h1 className="ut-display" style={{ fontSize: "clamp(1.7rem, 3vw, 2.3rem)", margin: "6px 0 4px" }}>
            Utsuri Objects
          </h1>
          <p className="ut-muted" style={{ margin: 0, fontSize: "var(--ut-type-body)" }}>
            Tactile desk instruments &amp; studio hardware — filtered live with Utsuri controls and a
            slide-over Cart Drawer.
          </p>
        </div>

        <Drawer
          open={cartOpen}
          onOpenChange={setCartOpen}
          side="right"
          triggerVariant="primary"
          trigger={
            <>
              <Icon name="shopping-cart" size="sm" /> Bag ({totalCount}) · ${subtotal}
            </>
          }
          title={`Your Bag (${totalCount})`}
          description="Free carbon-neutral courier on studio orders over $100."
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 8 }}>
            {cartItems.length === 0 ? (
              <div className="ut-empty-state">
                <strong className="ut-display">Your bag is empty</strong>
                <span className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
                  Add a brass keycap or desk mat to test live totals.
                </span>
              </div>
            ) : (
              <>
                {cartItems.map(({ product, qty }) => (
                  <div
                    key={product.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      paddingBottom: 10,
                      borderBottom: "1px solid var(--ut-border)",
                    }}
                  >
                    <div style={{ minInlineSize: 0 }}>
                      <strong style={{ fontSize: "var(--ut-type-body)", display: "block" }}>
                        {product.name}
                      </strong>
                      <span
                        className="ut-mono ut-muted"
                        style={{ fontSize: "var(--ut-type-caption)" }}
                        role="status"
                      >
                        {qty ? `$${product.price} × ${qty}` : "Removed"}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        minInlineSize: "calc(2 * var(--ut-control-h) + 32px)",
                      }}
                    >
                      <button
                        type="button"
                        className={qty ? "ut-icon-btn" : "ut-btn"}
                        style={{ flexGrow: qty ? 0 : 1 }}
                        aria-label={`${qty ? "Decrease" : "Undo removal of"} ${product.name}`}
                        onClick={() => updateQty(product.id, qty ? -1 : 1)}
                      >
                        {qty ? <Icon name="minus" size="sm" /> : "Undo"}
                      </button>
                      {qty > 0 && (
                        <>
                          <span className="ut-mono" style={{ minWidth: 20, textAlign: "center" }}>
                            {qty}
                          </span>
                          <button
                            type="button"
                            className="ut-icon-btn"
                            aria-label={`Increase ${product.name}`}
                            onClick={() => updateQty(product.id, 1)}
                          >
                            <Icon name="plus" size="sm" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    fontWeight: 600,
                  }}
                >
                  <span>Subtotal</span>
                  <span className="ut-mono" style={{ fontSize: "1.1rem" }}>
                    ${subtotal}
                  </span>
                </div>
                <Button
                  variant="primary"
                  style={{ width: "100%" }}
                  disabled={!totalCount}
                  onClick={() => {
                    history.reset();
                    setCart({});
                    setCartOpen(false);
                    order.report(`Demo order confirmed for $${subtotal}.`);
                  }}
                >
                  Checkout (${subtotal})
                </Button>
              </>
            )}
          </div>
        </Drawer>
      </div>
      {order.feedback}

      {/* Filter Bar */}
      <div className="ut-card" style={{ padding: 14, display: "flex", flexDirection: "column", gap: 14 }}>
        <div className="ut-toolbar" style={{ alignItems: "center" }}>
          <div style={{ flex: "1 1 240px", maxWidth: 300, minWidth: 0 }}>
            <SegmentedControl<"all" | "desk" | "optics" | "paper">
              aria-label="Filter product category"
              value={category}
              onValueChange={setCategory}
              options={[
                { value: "all", label: "All" },
                { value: "desk", label: "Desk" },
                { value: "optics", label: "Optics" },
                { value: "paper", label: "Paper" },
              ]}
            />
          </div>
          <div className="ut-input-group" style={{ flex: 1, minWidth: 180 }}>
            <span className="ut-input-adornment" aria-hidden="true">
              <Icon name="magnifying-glass" size="sm" />
            </span>
            <SearchInput
              type="text"
              value={query}
              onValueChange={setQuery}
              placeholder="Search brass, linen, loupe..."
              aria-label="Search store catalog"
            />
          </div>
          <div style={{ flex: "0 1 170px", minWidth: 0, width: "min(100%, 170px)" }}>
            <Select
              name="store-sort"
              label="Sort"
              hideLabel
              value={sortBy}
              onValueChange={setSortBy}
              options={[
                { value: "featured", label: "Sort: Featured" },
                { value: "price-asc", label: "Price: Low → High" },
                { value: "price-desc", label: "Price: High → Low" },
              ]}
            />
          </div>
        </div>
        <div style={{ maxWidth: 340 }}>
          <Slider
            label="Max Price ($)"
            value={maxPrice}
            onValueChange={setMaxPrice}
            min={30}
            max={160}
            step={10}
          />
        </div>
      </div>

      {/* Product Grid */}
      {filtered.length === 0 ? (
        <div className="ut-empty-state">
          <strong className="ut-display">No matching objects</strong>
          <span className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Try raising the price slider or clearing your search query.
          </span>
          <Button
            onClick={() => {
              setCategory("all");
              setMaxPrice(160);
              setQuery("");
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="site-three-col" style={{ alignItems: "stretch" }}>
          {filtered.map((p) => (
            <Card key={p.id} style={{ display: "flex", flexDirection: "column" }}>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                  flex: 1,
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {/* Abstract Optical Swatch Preview */}
                  <div
                    style={{
                      height: 118,
                      borderRadius: "var(--ut-radius-sm)",
                      background: `linear-gradient(135deg, color-mix(in oklch, ${p.swatch} 26%, var(--ut-surface-sunken)), var(--ut-surface-sunken))`,
                      border: "1px solid var(--ut-border)",
                      padding: 12,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <span className="ut-badge" data-tone="accent">
                        {p.tag}
                      </span>
                      <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                        ★ {p.rating}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span
                        style={{
                          width: 14,
                          height: 14,
                          borderRadius: "50%",
                          background: p.swatch,
                          border: "1px solid var(--ut-border-strong)",
                        }}
                      />
                      <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                        {p.category.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                        gap: 8,
                      }}
                    >
                      <strong className="ut-display" style={{ fontSize: "1.02rem" }}>
                        {p.name}
                      </strong>
                      <span className="ut-mono" style={{ fontWeight: 700 }}>
                        ${p.price}
                      </span>
                    </div>
                    <p className="ut-muted" style={{ fontSize: "var(--ut-type-caption)", margin: "4px 0 0" }}>
                      {p.spec}
                    </p>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div className="site-row" style={{ gap: 8, justifyContent: "space-between" }}>
                    <Button variant="primary" onClick={() => addToCart(p)}>
                      <Icon name="shopping-cart" size="sm" /> Add to Bag
                    </Button>
                    <Button variant="ghost" onClick={() => setQuickView(p)}>
                      Specs
                    </Button>
                  </div>
                  <span
                    role="status"
                    className="ut-field-hint"
                    style={{ minHeight: "1.5em", lineHeight: 1.5 }}
                  >
                    {cart[p.id] && !history.removed.has(p.id) ? `${cart[p.id]} in bag` : ""}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog
        open={quickView !== null}
        onOpenChange={(open) => {
          if (!open) setQuickView(null);
        }}
        title={quickView?.name ?? ""}
        description={quickView?.spec}
        cancelLabel="Close"
        confirmLabel={quickView ? `Add to Bag · $${quickView.price}` : "Add"}
        confirmVariant="primary"
        onConfirm={() => {
          if (quickView) addToCart(quickView);
        }}
      >
        <p className="ut-muted" style={{ fontSize: "var(--ut-type-body)", margin: "4px 0" }}>
          {quickView?.description}
        </p>
      </Dialog>
    </div>
  );
}
