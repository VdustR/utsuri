import {
  Avatar,
  ColorPicker,
  Divider,
  GaugeChart,
  Localization,
  MetricTile,
  OTPField,
  SizeMorph,
} from "utsuri";

const samples = [
  { locale: "en", label: "Average response time across every region", code: "Verification code" },
  { locale: "de", label: "Durchschnittliche Dienstleistungsvereinbarungen", code: "Bestätigungscode" },
  { locale: "zh-TW", label: "各地區雲端運算服務的平均回應時間", code: "驗證碼" },
  { locale: "ar", label: "متوسط زمن الاستجابة (Enterprise) في جميع المناطق", code: "رمز التحقق" },
];

export function TypeFixture() {
  return (
    <div className="type-fixture">
      <div data-morph="" style={{ inlineSize: 240, fontFamily: "Arial", fontSize: 14 }}>
        {(["width", "height", "both"] as const).map((axis) => (
          <button key={axis} type="button" className="ut-btn">
            <SizeMorph axis={axis}>Sync now</SizeMorph>
          </button>
        ))}
        <SizeMorph axis="both">Synchronize every project in this workspace</SizeMorph>
      </div>
      {samples.map(({ locale, label, code }) => (
        <Localization key={locale} locale={locale} timeZone="UTC">
          <section data-locale={locale} style={{ inlineSize: 180, marginBlockEnd: 32 }}>
            <MetricTile
              label={label}
              value={48210.5}
              decimals={1}
              prefix="$"
              delta={12.4}
              deltaSuffix="%"
              sparkline={[2, 4, 3, 6]}
            />
            <GaugeChart label={label} value={64} delta={2.5} unit="%" />
            <Divider label={label} />
            <nav className="ut-nav" aria-label={code}>
              <div className="ut-nav-group">
                <span className="ut-nav-heading">{label}</span>
              </div>
            </nav>
            <OTPField label={code} defaultValue="123456" />
            <ColorPicker label={code} value="#a1b2c3" onValueChange={() => {}} />
            <Avatar size="sm">林美</Avatar>
          </section>
        </Localization>
      ))}
    </div>
  );
}
