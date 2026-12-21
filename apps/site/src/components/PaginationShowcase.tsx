import React, { useMemo, useState } from "react";
import { Pagination, Select } from "utsuri";

const ALL_RECORDS = Array.from({ length: 42 }, (_, i) => ({
  id: `UT-${String(i + 101).padStart(3, "0")}`,
  title: [
    "OKLCH Contrast Solver",
    "WebGL2 Specular Blit",
    "Safe Triangle Corridor",
    "Cascading Fieldset",
    "Scroll-Driven Overflow Fade",
    "Portal Dialog Stacking",
  ][i % 6],
  layer: ["Tokens", "CSS", "Optics", "React"][i % 4],
}));

export function PaginationShowcase() {
  // Tier 1
  const [basicPage, setBasicPage] = useState(500);

  // Tier 2, 3 & 4: Controlled list slicing + page-size selector
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState("6");

  const sizeNum = Number(pageSize);
  const totalPages = Math.max(1, Math.ceil(ALL_RECORDS.length / sizeNum));
  const safePage = Math.min(page, totalPages);

  const slice = useMemo(() => {
    const start = (safePage - 1) * sizeNum;
    return ALL_RECORDS.slice(start, start + sizeNum);
  }, [safePage, sizeNum]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <h3 className="ut-display site-example-title">Standard Page Navigation</h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Choose a page or move one page at a time. In narrow views, type a page number and press Enter.
          </p>
        </div>

        <Pagination page={basicPage} totalPages={1000} onPageChange={setBasicPage} />
      </section>

      <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <h3 className="ut-display site-example-title">
            Live Sliced Feed + <code>Select</code> Page Size
          </h3>
          <p className="ut-muted" style={{ fontSize: "var(--ut-type-label)" }}>
            Changing page size recalculates <code>totalPages</code> and clamps the active page cleanly without
            out-of-range states.
          </p>
        </div>

        <div
          style={{
            borderRadius: "var(--ut-radius-md)",
            border: "1px solid var(--ut-border)",
            background: "var(--ut-surface)",
            overflow: "hidden",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            {slice.map((item, idx) => (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "10px 14px",
                  borderTop: idx > 0 ? "1px solid var(--ut-border)" : undefined,
                  fontSize: "var(--ut-type-label)",
                }}
              >
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                    {item.id}
                  </span>
                  <span>{item.title}</span>
                </div>
                <span className="ut-tag">{item.layer}</span>
              </div>
            ))}
          </div>

          <div
            className="ut-toolbar"
            style={{
              justifyContent: "space-between",
              alignItems: "center",
              padding: "10px 14px",
              borderTop: "1px solid var(--ut-border)",
              background: "var(--ut-surface-sunken)",
            }}
          >
            <div className="site-row" style={{ alignItems: "center", gap: 10 }}>
              <span className="ut-mono ut-muted" style={{ fontSize: "var(--ut-type-caption)" }}>
                Showing {(safePage - 1) * sizeNum + 1}–{Math.min(safePage * sizeNum, ALL_RECORDS.length)} of{" "}
                {ALL_RECORDS.length}
              </span>
              <div style={{ width: 132 }}>
                <Select
                  name="pg-size"
                  label="Rows per page"
                  hideLabel
                  value={pageSize}
                  onValueChange={(next) => {
                    setPageSize(next);
                    setPage(1);
                  }}
                  options={[
                    { value: "4", label: "4 / page" },
                    { value: "6", label: "6 / page" },
                    { value: "10", label: "10 / page" },
                  ]}
                />
              </div>
            </div>

            <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
      </section>
    </div>
  );
}
