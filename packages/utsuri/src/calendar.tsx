import { isoDay, type CalendarDay } from "./international.js";
import { useI18n } from "./localization.js";
import { useState } from "react";
import { parseDate, type CalendarDate } from "@internationalized/date";
import {
  Calendar as SingleCalendar,
  CalendarCell,
  CalendarGrid,
  CalendarMonthPicker,
  CalendarYearPicker,
  Button,
  type CalendarProps as AriaProps,
  type CalendarYearPickerAria,
} from "react-aria-components/Calendar";
import { RangeCalendar } from "react-aria-components/RangeCalendar";
import { I18nProvider } from "react-aria-components/I18nProvider";
import { Icon } from "./icons/react.js";
import { useDisabled } from "./disabled.js";
import { useFormReset } from "./form-reset.js";
import type { DateRange } from "./entry.js";

type Selection<T> = {
  value?: T;
  defaultValue?: T;
  onValueChange?: (value: T) => void;
};

type CalendarConfig = {
  ref?: React.Ref<HTMLDivElement>;
  className?: string;
  style?: React.CSSProperties;
  label: string;
  name?: string;
  locale?: string;
  min?: string;
  max?: string;
  firstDayOfWeek?: AriaProps<ReturnType<typeof parseDate>>["firstDayOfWeek"];
  defaultFocusedDate?: string;
  focusedDate?: string;
  onFocusedDateChange?: (isoDate: string) => void;
  events?: Readonly<Record<string, readonly string[]>>;
  emptyDayLabel?: string;
  isDateUnavailable?: (isoDate: string) => boolean;
  disabled?: boolean;
  readOnly?: boolean;
} & (
  | ({ mode?: "single" } & Selection<string | null>)
  | ({ mode: "multiple" } & Selection<readonly string[]>)
  | ({ mode: "range" } & Selection<DateRange | null>)
);

function useDates<T>(props: Selection<T>, empty: T) {
  const initial = props.defaultValue === undefined ? empty : props.defaultValue;
  const [local, setLocal] = useState(initial);
  const ref = useFormReset(() => setLocal(initial));
  const value = props.value === undefined ? local : props.value;
  function change(next: T) {
    if (props.value === undefined) setLocal(next);
    props.onValueChange?.(next);
  }
  return { ref, value, change };
}

function normalizeCalendarButtons(root: HTMLDivElement | null) {
  // React Aria 1.23 renders a screen-reader paging button without a type inside the calendar.
  for (const button of root?.querySelectorAll<HTMLButtonElement>('button[tabindex="-1"]:not([type])') ?? []) {
    button.type = "button";
    button.classList.add("ut-sr-only");
  }
}

type InputDate<T> = T extends string
  ? CalendarDay
  : T extends readonly string[]
    ? readonly CalendarDay[]
    : T extends DateRange
      ? { start: CalendarDay; end: CalendarDay }
      : T;
type CalendarInput<T> = {
  [K in keyof T]: K extends "min" | "max" | "defaultFocusedDate" | "focusedDate" | "value" | "defaultValue"
    ? InputDate<T[K]>
    : T[K];
};
export type CalendarProps = CalendarInput<CalendarConfig>;

function normalize(props: CalendarProps): CalendarConfig {
  const bounds = {
    min: props.min && isoDay(props.min),
    max: props.max && isoDay(props.max),
    focusedDate: props.focusedDate && isoDay(props.focusedDate),
    defaultFocusedDate: props.defaultFocusedDate && isoDay(props.defaultFocusedDate),
  };
  if (props.mode === "range") {
    const range = (v: typeof props.value) => v && { start: isoDay(v.start), end: isoDay(v.end) };
    return { ...props, ...bounds, value: range(props.value), defaultValue: range(props.defaultValue) };
  }
  if (props.mode === "multiple")
    return {
      ...props,
      ...bounds,
      value: props.value?.map(isoDay),
      defaultValue: props.defaultValue?.map(isoDay),
    };
  return {
    ...props,
    ...bounds,
    value: props.value && isoDay(props.value),
    defaultValue: props.defaultValue && isoDay(props.defaultValue),
  };
}

function CalendarBody(props: CalendarConfig & { inactive: boolean }) {
  const { formatDate, text, direction, locale } = useI18n(props.locale);
  const { label, name, min, max, defaultFocusedDate, inactive, readOnly, firstDayOfWeek, isDateUnavailable } =
    props;
  const common = {
    ref: normalizeCalendarButtons,
    "aria-label": label,
    firstDayOfWeek,
    isDisabled: inactive,
    isReadOnly: readOnly,
    minValue: min ? parseDate(min) : undefined,
    maxValue: max ? parseDate(max) : undefined,
    focusedValue: props.focusedDate ? parseDate(props.focusedDate) : undefined,
    onFocusChange: (date: CalendarDate) => props.onFocusedDateChange?.(date.toString()),
    defaultFocusedValue: defaultFocusedDate ? parseDate(defaultFocusedDate) : undefined,
    isDateUnavailable:
      isDateUnavailable && ((date: { toString(): string }) => isDateUnavailable(date.toString())),
  };
  const picker = (options: CalendarYearPickerAria) => (
    <select
      className="ut-input"
      aria-label={options["aria-label"]}
      value={options.value}
      disabled={inactive}
      onChange={(event) => options.onChange(Number(event.target.value))}
    >
      {options.items.map((item) => (
        <option key={item.id} value={item.id}>
          {item.formatted}
        </option>
      ))}
    </select>
  );
  const grid = ({
    state,
  }: {
    state: { focusedDate: CalendarDate; setFocusedDate: (value: CalendarDate) => void };
  }) => {
    const focus = state.focusedDate;
    const day = focus.toString();
    const entries = props.events?.[day] ?? [];
    return (
      <>
        <div role="group" aria-label={label} className="ut-calendar-nav">
          <Button slot="previous" className="ut-icon-btn" data-variant="ghost">
            <Icon name="caret-left" />
          </Button>
          <CalendarMonthPicker>{picker}</CalendarMonthPicker>
          <CalendarYearPicker>
            {(options) =>
              picker({
                ...options,
                onChange: (key) => {
                  if (key === null) return;
                  const target = focus.add({ years: Number(key) - Number(options.value) });
                  const { minValue, maxValue } = common;
                  if (minValue && target.compare(minValue) < 0) state.setFocusedDate(minValue);
                  else if (maxValue && target.compare(maxValue) > 0) state.setFocusedDate(maxValue);
                  else state.setFocusedDate(target);
                },
              })
            }
          </CalendarYearPicker>
          <Button slot="next" className="ut-icon-btn" data-variant="ghost">
            <Icon name="caret-right" />
          </Button>
        </div>
        <CalendarGrid weekdayStyle={direction === "rtl" ? "narrow" : "short"}>
          {(date) => {
            const iso = date.toString();
            const events = props.events?.[iso];
            return (
              <CalendarCell
                className="ut-day"
                date={date}
                data-date={iso}
                data-events={events?.length || undefined}
                aria-description={events && new Intl.ListFormat(locale).format(events)}
              />
            );
          }}
        </CalendarGrid>
        {props.events && (
          <div className="ut-agenda" aria-live="polite">
            <time dateTime={day}>
              {formatDate(day, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </time>
            {entries.length ? (
              <ul>
                {entries.map((entry, i) => (
                  <li key={i}>{entry}</li>
                ))}
              </ul>
            ) : (
              <span className="ut-field-hint">{props.emptyDayLabel ?? text("noEvents")}</span>
            )}
          </div>
        )}
      </>
    );
  };
  if (props.mode === "range") {
    return (
      <DateSelection<DateRange | null> config={props} empty={null} inactive={inactive}>
        {(value, change) => (
          <>
            <RangeCalendar
              {...common}
              value={value && { start: parseDate(value.start), end: parseDate(value.end) }}
              onChange={(v) => change({ start: v.start.toString(), end: v.end.toString() })}
            >
              {grid}
            </RangeCalendar>
            {name && value && (
              <>
                <input type="hidden" name={name + ".start"} value={value.start} />
                <input type="hidden" name={name + ".end"} value={value.end} />
              </>
            )}
          </>
        )}
      </DateSelection>
    );
  }
  if (props.mode === "multiple") {
    return (
      <DateSelection<readonly string[]> config={props} empty={[]} inactive={inactive}>
        {(value, change) => {
          const dates = [...new Set(value)];
          return (
            <>
              <SingleCalendar
                {...common}
                selectionMode="multiple"
                value={dates.map((date) => parseDate(date))}
                onChange={(v) => change(v.map((date) => date.toString()))}
              >
                {grid}
              </SingleCalendar>
              {name && dates.map((date) => <input type="hidden" name={name} value={date} key={date} />)}
            </>
          );
        }}
      </DateSelection>
    );
  }
  return (
    <DateSelection<string | null> config={props} empty={null} inactive={inactive}>
      {(value, change) => (
        <>
          <SingleCalendar
            {...common}
            value={value ? parseDate(value) : null}
            onChange={(v) => change(v.toString())}
          >
            {grid}
          </SingleCalendar>
          {name && value && <input type="hidden" name={name} value={value} />}
        </>
      )}
    </DateSelection>
  );
}

function DateSelection<T>({
  config,
  empty,
  inactive,
  children,
}: {
  config: Selection<T>;
  empty: T;
  inactive: boolean;
  children: (value: T, change: (next: T) => void) => React.ReactNode;
}) {
  const { ref, value, change } = useDates(config, empty);
  return (
    <fieldset className="ut-calendar" ref={ref} disabled={inactive}>
      {children(value, change)}
    </fieldset>
  );
}

export function Calendar(props: CalendarProps) {
  const { locale, direction } = useI18n(props.locale);
  const inactive = useDisabled(props.disabled);
  const { ref, className, style } = props;
  return (
    <I18nProvider locale={locale}>
      <div ref={ref} className={className} style={style} dir={direction} lang={locale}>
        <CalendarBody key={props.mode ?? "single"} {...normalize(props)} inactive={inactive} />
      </div>
    </I18nProvider>
  );
}
