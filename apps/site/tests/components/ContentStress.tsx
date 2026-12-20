import { useState } from "react";
import {
  Badge,
  Button,
  Callout,
  Card,
  Checkbox,
  EmptyState,
  Icon,
  SegmentedControl,
  Select,
  Slider,
  Swap,
  Tag,
} from "utsuri";

const languages = [
  {
    value: "en",
    label: "English",
    title: "Cloud services",
    status: "Awaiting review",
    action: "Approve invoice",
    periods: ["Monthly", "Annual"],
    confirm: "I checked the billing details",
    saved: "Approved",
    empty: "No invoices",
    restore: "Show sample",
  },
  {
    value: "zh-TW",
    label: "繁體中文",
    title: "雲端運算服務",
    status: "等待審核",
    action: "核准帳單",
    periods: ["每月", "每年"],
    confirm: "我已確認帳單明細",
    saved: "已核准",
    empty: "尚無帳單",
    restore: "顯示範例",
  },
  {
    value: "ja",
    label: "日本語",
    title: "クラウドサービス",
    status: "確認待ち",
    action: "請求書を承認",
    periods: ["月払い", "年払い"],
    confirm: "請求内容を確認しました",
    saved: "承認済み",
    empty: "請求書はありません",
    restore: "サンプルを表示",
  },
  {
    value: "de",
    label: "Deutsch",
    title: "Cloud-Dienstleistungen",
    status: "Überprüfung ausstehend",
    action: "Rechnung genehmigen",
    periods: ["Monatlich", "Jährlich"],
    confirm: "Ich habe die Rechnungsdetails geprüft",
    saved: "Genehmigt",
    empty: "Keine Rechnungen",
    restore: "Beispiel anzeigen",
  },
  {
    value: "ar",
    label: "العربية",
    title: "الخدمات السحابية",
    status: "بانتظار المراجعة",
    action: "اعتماد الفاتورة",
    periods: ["شهري", "سنوي"],
    confirm: "راجعت تفاصيل الفاتورة",
    saved: "تم الاعتماد",
    empty: "لا توجد فواتير",
    restore: "عرض المثال",
  },
];

const modes = [
  { value: "typical", label: "Typical" },
  { value: "long", label: "Extreme" },
  { value: "empty", label: "Empty" },
];

export function ContentStress() {
  const [locale, setLocale] = useState("en");
  const [mode, setMode] = useState("long");
  const [width, setWidth] = useState(420);
  const [scale, setScale] = useState(100);
  const [spacing, setSpacing] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [name, setName] = useState("");
  const [period, setPeriod] = useState("0");
  const [checked, setChecked] = useState(false);
  const [approved, setApproved] = useState(false);
  const language = languages.find((item) => item.value === locale)!;
  const long = mode === "long";
  const customer = name.trim() || (long ? "Studio 👩🏽‍💻 / " + "NorthernObservatory".repeat(5) : "Studio Ota");
  const amount = new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(
    (long ? 1234567.89 : 49) * (period === "0" ? 1 : 12),
  );
  function resetApproval() {
    setChecked(false);
    setApproved(false);
  }
  function changeMode(value: string) {
    setMode(value);
    resetApproval();
  }
  return (
    <div className="content-stress">
      <header>
        <h1 className="ut-display">Content stress</h1>
        <p className="ut-muted">
          Try a long name, change the language or narrow the invoice. Check that you can still read the amount
          and approve it.
        </p>
      </header>
      <div className="stress-workspace">
        <Card>
          <h2 className="ut-display" id="conditions">
            Test conditions
          </h2>
          <a className="stress-jump" href="#invoice">
            Jump to invoice ↓
          </a>
          <SegmentedControl aria-label="Content" value={mode} onValueChange={changeMode} options={modes} />
          <div>
            <Select label="Language" value={locale} onValueChange={setLocale} options={languages} />
          </div>
          <label className="ut-field">
            Customer name
            <input
              className="ut-input"
              value={name}
              placeholder="Use sample name"
              onChange={(event) => {
                setName(event.target.value);
                resetApproval();
              }}
            />
          </label>
          <Slider
            label="Maximum width (px)"
            min={200}
            max={720}
            step={20}
            value={width}
            onValueChange={setWidth}
          />
          <Slider
            label="Text size (%)"
            min={100}
            max={200}
            step={25}
            value={scale}
            onValueChange={setScale}
          />
          <Checkbox label="Expanded text spacing" checked={spacing} onCheckedChange={setSpacing} />
          <Checkbox label="Fallback font" checked={fallback} onCheckedChange={setFallback} />
          <Button
            onClick={() => {
              changeMode("long");
              setLocale("en");
              setWidth(420);
              setScale(100);
              setSpacing(false);
              setFallback(false);
              setName("");
              setPeriod("0");
            }}
          >
            Reset conditions
          </Button>
        </Card>
        <div className="stress-stage" id="invoice">
          <a className="stress-jump" href="#conditions">
            ↑ Test conditions
          </a>
          <div
            data-specimen=""
            lang={locale}
            dir={locale === "ar" ? "rtl" : "ltr"}
            data-spacing={spacing}
            data-fallback={fallback}
            style={{ maxInlineSize: width, fontSize: scale + "%" }}
          >
            {mode === "empty" ? (
              <EmptyState
                title={language.empty}
                action={<Button onClick={() => changeMode("typical")}>{language.restore}</Button>}
              />
            ) : (
              <Card>
                <div className="stress-summary">
                  <Badge tone={approved ? "success" : "accent"} role="status">
                    <Swap stateKey={approved} labels={{ true: language.saved, false: language.status }} />
                  </Badge>
                  <Tag>
                    <bdi>INV-0042</bdi>
                  </Tag>
                </div>
                <h2 className="ut-display">{language.title}</h2>
                <bdi>{customer}</bdi>
                <div className="ut-kpi">
                  <bdi className="ut-kpi-value">{amount}</bdi>
                </div>
                <SegmentedControl
                  aria-label={language.title}
                  value={period}
                  options={language.periods.map((label, i) => ({ label, value: String(i) }))}
                  onValueChange={(value) => {
                    setPeriod(value);
                    resetApproval();
                  }}
                />
                {long && (
                  <Callout>
                    <bdi>https://example.org/invoices/{"ab9c".repeat(20)}</bdi>
                  </Callout>
                )}
                <Checkbox
                  label={language.confirm}
                  checked={checked}
                  onCheckedChange={(value) => {
                    setChecked(value);
                    setApproved(false);
                  }}
                />
                <Button variant="primary" disabled={!checked || approved} onClick={() => setApproved(true)}>
                  <Icon name="check" />
                  <Swap stateKey={approved} labels={{ true: language.saved, false: language.action }} />
                </Button>
              </Card>
            )}
          </div>
        </div>
      </div>
      <p>
        Width is capped by the available space. Text size affects the invoice only. Use browser zoom to test
        the whole page.
      </p>
    </div>
  );
}
