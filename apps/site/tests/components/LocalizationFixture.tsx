import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Calendar,
  CommandPalette,
  CopyButton,
  Dialog,
  Localization,
  NumberField,
  Pagination,
  Select,
  Slider,
  useLocalization,
} from "utsuri";

const editions = {
  "zh-TW": ["繁體中文", "台北", "預約人數", "場次", "上午", "下午", "檢視預約", "預約日期", "指令", "預算"],
  "en-US": [
    "English",
    "Taipei",
    "Guests",
    "Session",
    "Morning",
    "Afternoon",
    "Review booking",
    "Visit date",
    "Commands",
    "Budget",
  ],
  "ja-JP": ["日本語", "台北", "人数", "時間帯", "午前", "午後", "予約の確認", "訪問日", "コマンド", "予算"],
  "de-DE": [
    "Deutsch",
    "Taipeh",
    "Gäste",
    "Zeitraum",
    "Vormittag",
    "Nachmittag",
    "Buchung prüfen",
    "Besuchstag",
    "Befehle",
    "Budget",
  ],
  "ar-EG": [
    "العربية",
    "تايبيه",
    "الضيوف",
    "الفترة",
    "صباحًا",
    "مساءً",
    "مراجعة الحجز",
    "تاريخ الزيارة",
    "الأوامر",
    "الميزانية",
  ],
} as const;
type Edition = keyof typeof editions;
const locales = Object.keys(editions) as Edition[];
const zones = ["Asia/Taipei", "Asia/Tokyo", "Europe/Berlin", "Africa/Cairo", "America/Los_Angeles", "UTC"];
const instant = "2028-02-29T00:30:00Z";

function Receipt() {
  const { formatInstant, formatDate, locale, formatNumber } = useLocalization();
  const [, city, guests, session, morning, afternoon, review, date, commands, budget] =
    editions[locale as Edition];
  const [day, setDay] = useState("2028-02-29");
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(2);
  const [slot, setSlot] = useState("am");
  const [limit, setLimit] = useState(40);
  const total = new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "TWD",
    minimumFractionDigits: 2,
  }).format(count * 625.25);
  return (
    <article className="ut-card" style={{ display: "grid", gap: 16, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <div
        style={{
          display: "flex",
          gap: 12,
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "baseline",
        }}
      >
        <h3 className="ut-display" style={{ fontSize: "1.35rem" }}>
          {city} · <bdi>UT-{203 + page}</bdi>
        </h3>
        <bdi className="ut-mono" data-price="">
          {total}
        </bdi>
      </div>
      <div style={{ display: "grid", gap: 4 }}>
        <time dateTime={day}>{formatDate(day, { dateStyle: "full" })}</time>
        <time className="ut-muted" dateTime={instant}>
          {formatInstant(instant, { dateStyle: "medium", timeStyle: "short" })}
        </time>
      </div>
      <NumberField label={guests} min={1} max={12} value={count} onValueChange={(n) => setCount(n ?? 1)} />
      <Slider label={budget} min={0} max={100} value={limit} onValueChange={setLimit} />
      <Select
        label={session}
        value={slot}
        onValueChange={setSlot}
        options={[
          { value: "am", label: morning },
          { value: "pm", label: afternoon },
        ]}
      />
      <Calendar
        label={date}
        name="date"
        value={day}
        onValueChange={(value) => {
          if (value) setDay(value);
        }}
      />
      <Pagination page={page} onPageChange={setPage} totalPages={12} />
      <div className="ut-control-row">
        <Dialog trigger={review} title={review} description={city}>
          <p>
            {formatDate(day, { dateStyle: "long" })} · {slot === "am" ? morning : afternoon}
          </p>
          <p>
            {guests} · {formatNumber(count)} · <bdi>{total}</bdi>
          </p>
        </Dialog>
        <CopyButton value={day} />
        <CommandPalette
          trigger={commands}
          actions={[
            { value: "am", label: morning, onSelect: () => setSlot("am") },
            { value: "pm", label: afternoon, onSelect: () => setSlot("pm") },
          ]}
        />
      </div>
    </article>
  );
}

function Example({ initial, name }: { initial: Edition; name: string }) {
  const [locale, setLocale] = useState(initial);
  const [zone, setZone] = useState("Asia/Taipei");
  const [root, setRoot] = useState<ShadowRoot>();
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = host.current!;
    let active = true;
    void import("utsuri/shadow").then(({ adoptStyles }) => {
      if (!active) return;
      const tree = el.shadowRoot ?? el.attachShadow({ mode: "open" });
      adoptStyles(tree);
      setRoot(tree);
    });
    return () => {
      active = false;
    };
  }, []);
  return (
    <section aria-label={name}>
      <div className="localization-options">
        <Select
          label="Language"
          value={locale}
          onValueChange={(v) => setLocale(v as Edition)}
          options={locales.map((value) => ({ value, label: editions[value][0] }))}
        />
        <Select
          label="Time zone"
          value={zone}
          onValueChange={setZone}
          options={zones.map((value) => ({ value, label: value }))}
        />
      </div>
      <div data-widget={name} ref={host} lang={locale} />
      {root &&
        createPortal(
          <Localization root={root} timeZone={zone}>
            <Receipt />
          </Localization>,
          root,
        )}
    </section>
  );
}

export function LocalizationFixture() {
  return (
    <article className="localization-fixture">
      <header>
        <h1 className="ut-display">Localization</h1>
        <p>
          Compare two independent booking widgets. Change the guest count or select a day, then switch
          languages. Each widget keeps its own choices.
        </p>
        <p>
          The visit stays on the selected day. The time below it shows when the booking was made. Try Los
          Angeles to move that timestamp to the previous day.
        </p>
      </header>
      <div className="localization-pair">
        <Example initial="zh-TW" name="First booking" />
        <Example initial="ar-EG" name="Second booking" />
      </div>
      <footer>
        Each widget runs inside a separate shadow root. Try Ctrl or ⌘ + K inside either one.{" "}
        <a href="/foundations#localization">Read the embedding guide</a>.
      </footer>
    </article>
  );
}
