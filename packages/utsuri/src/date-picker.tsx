import { Popover as BasePopover } from "@base-ui/react/popover";
import { parseDate } from "@internationalized/date";
import { useEffect, useId, useRef, useState, type CSSProperties, type Ref } from "react";
import type { CalendarProps as AriaCalendarProps } from "react-aria-components/Calendar";
import { Calendar } from "./calendar.js";
import { useDisabled } from "./disabled.js";
import { useFormReset } from "./form-reset.js";
import { Icon } from "./icons/react.js";
import { isoDay, type CalendarDay } from "./international.js";
import { useI18n } from "./localization.js";
import { useMergedRefs } from "./merge-refs.js";
import { getOpticsEngine } from "./optics/index.js";

export interface DatePickerProps {
  ref?: Ref<HTMLDivElement>;
  className?: string;
  style?: CSSProperties;
  label: string;
  hideLabel?: boolean;
  name?: string;
  locale?: string;
  placeholder?: string;
  value?: CalendarDay | null;
  defaultValue?: CalendarDay | null;
  onValueChange?: (value: string | null) => void;
  minValue?: CalendarDay;
  maxValue?: CalendarDay;
  min?: CalendarDay;
  max?: CalendarDay;
  firstDayOfWeek?: AriaCalendarProps<ReturnType<typeof parseDate>>["firstDayOfWeek"];
  isDateUnavailable?: (isoDate: string) => boolean;
  disabled?: boolean;
  readOnly?: boolean;
  dateStyle?: Intl.DateTimeFormatOptions["dateStyle"];
}

export function DatePicker({
  ref,
  className,
  style,
  label,
  hideLabel = false,
  name,
  locale: localeProp,
  placeholder,
  value,
  defaultValue,
  onValueChange,
  minValue,
  maxValue,
  min,
  max,
  firstDayOfWeek,
  isDateUnavailable,
  disabled,
  readOnly,
  dateStyle = "medium",
}: DatePickerProps) {
  const { locale, direction, formatDate, text, portal } = useI18n(localeProp);
  const resolvedPlaceholder = placeholder ?? text("selectDate");
  const initial = defaultValue ? isoDay(defaultValue) : null;
  const [local, setLocal] = useState<string | null>(initial);
  const [open, setOpen] = useState(false);
  const current = value !== undefined ? (value ? isoDay(value) : null) : local;
  const inactive = useDisabled(disabled);

  const triggerId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const opticsRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = opticsRef.current;
    if (!el || el.closest(".ut-btn-group")) return;
    return getOpticsEngine(el).attach(el, "interactive");
  }, []);
  const mergedTriggerRef = useMergedRefs(triggerRef, opticsRef);

  const resetRef = useFormReset<HTMLDivElement>(() => {
    setLocal(initial);
    setOpen(false);
  });
  const mergedRootRef = useMergedRefs(resetRef, ref);

  const displayText = current ? formatDate(current, { dateStyle }) : resolvedPlaceholder;

  return (
    <div
      ref={mergedRootRef}
      className={className ? `ut-field ${className}` : "ut-field"}
      style={style}
      dir={direction}
      lang={locale}
    >
      <label htmlFor={triggerId} className={hideLabel ? "ut-sr-only" : "ut-field-label"}>
        {label}
      </label>
      <BasePopover.Root
        open={open}
        onOpenChange={(next) => {
          if (!inactive) setOpen(next);
        }}
      >
        <BasePopover.Trigger
          id={triggerId}
          ref={mergedTriggerRef}
          className="ut-select-trigger"
          disabled={inactive}
          data-ut-enabled={disabled === false ? "true" : undefined}
        >
          <span className={current ? undefined : "ut-muted"}>{displayText}</span>
          <Icon name="caret-down" size="sm" />
        </BasePopover.Trigger>
        <BasePopover.Portal {...portal}>
          <BasePopover.Positioner
            side="bottom"
            align="start"
            sideOffset={6}
            style={{ zIndex: "var(--ut-z-overlay)" }}
          >
            <BasePopover.Popup className="ut-popover-content ut-date-picker-popup" finalFocus={triggerRef}>
              <div className="ut-scroll-body">
                <Calendar
                  mode="single"
                  label={label}
                  locale={localeProp}
                  value={current}
                  defaultFocusedDate={current ?? undefined}
                  min={minValue ?? min}
                  max={maxValue ?? max}
                  firstDayOfWeek={firstDayOfWeek}
                  isDateUnavailable={isDateUnavailable}
                  disabled={inactive}
                  readOnly={readOnly}
                  onValueChange={(next) => {
                    if (value === undefined) setLocal(next);
                    onValueChange?.(next);
                    setOpen(false);
                  }}
                />
              </div>
            </BasePopover.Popup>
          </BasePopover.Positioner>
        </BasePopover.Portal>
      </BasePopover.Root>
      {name && current && <input type="hidden" name={name} value={current} disabled={inactive} />}
    </div>
  );
}
