import { messages } from "./messages.js";

export type CalendarDay = string | { readonly calendarId: string; toString(): string };
export type Instant = string | Date | number | { readonly epochMilliseconds: number };

type TemporalAPI = {
  PlainDate: {
    from(value: string): { toLocaleString(locale: string, options: Intl.DateTimeFormatOptions): string };
  };
  Instant: { from(value: string): { epochMilliseconds: number } };
};

function temporal() {
  return (globalThis as typeof globalThis & { Temporal?: TemporalAPI }).Temporal;
}

export function isoDay(day: CalendarDay) {
  const iso = day.toString();
  if (!/^\d{4}-\d\d-\d\d$/.test(iso) || (typeof day !== "string" && day.calendarId !== "iso8601")) {
    throw new RangeError("Expected an ISO calendar date");
  }
  return iso;
}

export function languageTag(tag?: string) {
  if (tag) {
    try {
      return Intl.getCanonicalLocales(tag)[0] ?? "en-US";
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
    }
  }
  return "en-US";
}

export function international(locale: string, timeZone = "UTC") {
  const language = new Intl.Locale(locale).language;
  const key =
    language === "zh" || language === "ja" || language === "de" || language === "ar" ? language : "en";
  const numbers = new Intl.NumberFormat(locale);
  const digits = new Intl.NumberFormat(locale, { useGrouping: false });
  const numerals = Array.from({ length: 10 }, (_, i) => digits.format(i));
  const plural = new Intl.PluralRules(locale);
  function text(id: keyof typeof messages, first?: string | number, second?: string | number) {
    return messages[id][key].replace(/[#@]/g, (token) => {
      const value = token === "#" ? first : second;
      return typeof value === "number" ? digits.format(value) : (value ?? "");
    });
  }
  function formatDate(day: CalendarDay, options: Omit<Intl.DateTimeFormatOptions, "timeZone"> = {}) {
    const iso = isoDay(day);
    const api = temporal();
    const settings = { ...options, calendar: "gregory" };
    if (api?.PlainDate) return api.PlainDate.from(iso).toLocaleString(locale, settings);
    const date = new Date(iso + "T00:00:00Z");
    if (date.toISOString().slice(0, 10) !== iso) throw new RangeError("Invalid ISO calendar date");
    return new Intl.DateTimeFormat(locale, { ...settings, timeZone: "UTC" }).format(date);
  }
  function formatInstant(
    value: Instant,
    options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" },
  ) {
    if (typeof value === "string" && !/T.*(?:Z|[+-]\d\d:\d\d)$/i.test(value))
      throw new RangeError("Expected an instant with an offset");
    const ms =
      typeof value === "string"
        ? (temporal()?.Instant.from(value).epochMilliseconds ?? Date.parse(value))
        : typeof value === "number"
          ? value
          : "epochMilliseconds" in value
            ? value.epochMilliseconds
            : value.getTime();
    return new Intl.DateTimeFormat(locale, { timeZone, ...options }).format(ms);
  }
  return {
    locale,
    timeZone,
    text,
    formatDate,
    formatInstant,
    plural,
    percent: new Intl.NumberFormat(locale, { style: "percent" }).format,
    formatNumber: numbers.format,
    digits: digits.format,
    numerals,
    ascii: (value: string) =>
      Array.from(value, (c) => (numerals.includes(c) ? String(numerals.indexOf(c)) : c)).join(""),
    copyLabels: { pending: text("copying"), success: text("copied"), error: text("copyError") },
  };
}
