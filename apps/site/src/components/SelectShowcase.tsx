import React, { useState } from "react";
import { Button, Fieldset, Select, Combobox, Switch } from "utsuri";

const CLUSTERS_BY_REGION: Record<string, ReadonlyArray<{ value: string; label: string }>> = {
  "ap-east": [
    { value: "tpe-1", label: "Taipei Edge (tpe-1)" },
    { value: "hkg-1", label: "Hong Kong Core (hkg-1)" },
  ],
  "ap-northeast": [
    { value: "tyo-1", label: "Tokyo Primary (tyo-1)" },
    { value: "osa-1", label: "Osaka Standby (osa-1)" },
  ],
  "us-west": [
    { value: "sfo-1", label: "San Francisco (sfo-1)" },
    { value: "pdx-1", label: "Oregon (pdx-1)" },
  ],
};

export function SelectShowcase() {
  const [locked, setLocked] = useState(false);

  // Tier 4: Dependent cascading selects
  const [region, setRegion] = useState("ap-east");
  const [cluster, setCluster] = useState("tpe-1");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* Tier 1: Select */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 1 · Select
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Choose a preset from the list
          </h3>
        </div>
        <div style={{ maxWidth: 340 }}>
          <Select
            label="Theme Preset"
            defaultValue="rose-pine-dawn"
            options={[
              { value: "gruvbox-dark", label: "Gruvbox Medium Dark" },
              { value: "rose-pine-dawn", label: "Rosé Pine Dawn" },
              { value: "everforest-light", label: "Everforest Medium Light" },
              { value: "catppuccin-mocha", label: "Catppuccin Mocha" },
              { value: "solarized-dark", label: "Solarized Dark" },
              { value: "tokyo-night", label: "Tokyo Night" },
            ]}
          />
        </div>
      </section>

      {/* Tier 2: CJK IME Composition Safety & Disabled Cascade */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="site-row" style={{ justifyContent: "space-between" }}>
          <div>
            <span className="ut-badge" data-tone="accent">
              Tier 2 · CJK IME Safe &amp; Disabled Context
            </span>
            <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
              Use <code>Combobox</code> to filter by language
            </h3>
          </div>
          <label className="site-row" style={{ gap: 6, fontSize: "0.84rem" }}>
            <Switch aria-label="Disable language search" checked={locked} onCheckedChange={setLocked} />
            <span>Disabled</span>
          </label>
        </div>

        <Fieldset disabled={locked} style={{ maxWidth: 340 }}>
          <Combobox
            label="Locale (Try typing 中文 / 日本語)"
            defaultValue="zh-tw"
            searchPlaceholder="搜尋語言或輸入中文..."
            options={[
              { value: "zh-tw", label: "繁體中文（台灣）— Traditional Chinese" },
              { value: "ja-jp", label: "日本語 — Japanese" },
              { value: "en-us", label: "English (United States)" },
              { value: "ko-kr", label: "한국어 — Korean" },
            ]}
          />
        </Fieldset>
      </section>

      {/* Tier 3 & 4: Cascading Dependent Selects + Inline Toolbar Alignment */}
      <section style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div>
          <span className="ut-badge" data-tone="accent">
            Tier 3 &amp; 4 · Dependent Selects &amp; Toolbar Composition
          </span>
          <h3 className="ut-display" style={{ fontSize: "1.05rem", marginTop: 6 }}>
            Region → Cluster Cascading Filter Bar (Exact <code>--ut-control-h</code> Baseline)
          </h3>
        </div>

        <div className="ut-toolbar">
          <div className="ut-toolbar-group">
            <div style={{ width: 200 }}>
              <Select
                label="Region"
                hideLabel
                value={region}
                onValueChange={(next) => {
                  setRegion(next);
                  const first = CLUSTERS_BY_REGION[next]?.[0];
                  if (first) setCluster(first.value);
                }}
                options={[
                  { value: "ap-east", label: "Region: AP East" },
                  { value: "ap-northeast", label: "Region: AP Northeast" },
                  { value: "us-west", label: "Region: US West" },
                ]}
              />
            </div>
            <div style={{ width: 240 }}>
              <Select
                label="Cluster"
                hideLabel
                value={cluster}
                onValueChange={setCluster}
                options={CLUSTERS_BY_REGION[region] ?? []}
              />
            </div>
            <Button variant="primary">Apply Target</Button>
          </div>
          <span
            className="ut-mono ut-muted"
            style={{ fontSize: "0.78rem", lineHeight: "var(--ut-control-h)" }}
          >
            {region} / {cluster}
          </span>
        </div>
      </section>
    </div>
  );
}
