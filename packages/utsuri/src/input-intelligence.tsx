import { useRef, useState, type ComponentPropsWithRef, type KeyboardEvent as ReactKey } from "react";
import { useDisabled } from "./disabled.js";

type Key = Pick<KeyboardEvent, "key" | "isComposing" | "keyCode" | "which">;

export function isComposingKey(event: Key) {
  return event.isComposing || event.keyCode === 229 || event.which === 229 || event.key === "Process";
}

export function shouldSkipShortcut(event: KeyboardEvent) {
  if (event.defaultPrevented || event.repeat || isComposingKey(event)) return true;
  return event
    .composedPath()
    .some(
      (node) =>
        node instanceof HTMLElement &&
        (node.isContentEditable ||
          node.matches(
            'input, textarea, select, [role="textbox"], [role="searchbox"], [role="combobox"], [role="spinbutton"]',
          )),
    );
}

export function guardSuggestionKey(event: ReactKey<HTMLInputElement> & { preventBaseUIHandler(): void }) {
  if (event.defaultPrevented || isComposingKey(event.nativeEvent) || (event.repeat && event.key === "Enter"))
    event.preventBaseUIHandler();
}

export function commitEnter(event: ReactKey<HTMLInputElement | HTMLTextAreaElement>, accept: () => void) {
  const field = event.currentTarget;
  if (
    event.defaultPrevented ||
    field.matches(":disabled") ||
    field.readOnly ||
    event.key !== "Enter" ||
    event.shiftKey ||
    event.ctrlKey ||
    event.altKey ||
    event.metaKey ||
    isComposingKey(event.nativeEvent)
  )
    return;
  event.preventDefault();
  if (!event.repeat) accept();
}

let segments: Intl.Segmenter | undefined;
export function countGraphemes(value: string) {
  segments ??= new Intl.Segmenter(undefined, { granularity: "grapheme" });
  let count = 0;
  for (const _ of segments.segment(value)) count++;
  return count;
}

export type SearchInputProps = Omit<
  ComponentPropsWithRef<"input">,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  type?: "text" | "search";
  onValueChange: (value: string) => void;
} & ({ value: string; defaultValue?: never } | { value?: undefined; defaultValue?: string });

export function SearchInput({
  value,
  onValueChange,
  type = "search",
  className = "ut-input",
  disabled,
  onCompositionStart,
  onCompositionEnd,
  onBlur,
  ...props
}: SearchInputProps) {
  const [draft, setDraft] = useState<string>();
  const composing = useRef(false);
  const finish = (text: string) => {
    if (!composing.current) return;
    composing.current = false;
    setDraft(undefined);
    if (text !== value) onValueChange(text);
  };
  return (
    <input
      type={type}
      className={className}
      enterKeyHint="search"
      autoComplete="off"
      {...props}
      disabled={useDisabled(disabled)}
      value={value === undefined ? undefined : (draft ?? value)}
      onCompositionStart={(event) => {
        composing.current = true;
        setDraft(event.currentTarget.value);
        onCompositionStart?.(event);
      }}
      onChange={(event) => {
        const text = event.currentTarget.value;
        if (composing.current) setDraft(text);
        else if (text !== value) onValueChange(text);
      }}
      onCompositionEnd={(event) => {
        finish(event.currentTarget.value);
        onCompositionEnd?.(event);
      }}
      onBlur={(event) => {
        finish(event.currentTarget.value);
        onBlur?.(event);
      }}
    />
  );
}

export type ComposerInputProps = ComponentPropsWithRef<"textarea">;

export function ComposerInput({
  onKeyDown,
  disabled,
  className = "ut-composer-input",
  ...props
}: ComposerInputProps) {
  return (
    <textarea
      enterKeyHint="send"
      {...props}
      className={className}
      disabled={useDisabled(disabled)}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        const form = event.currentTarget.form;
        if (!form) return;
        commitEnter(event, () => {
          const submit = Array.from(form.elements).find(
            (control): control is HTMLButtonElement | HTMLInputElement =>
              (control instanceof HTMLButtonElement || control instanceof HTMLInputElement) &&
              control.type === "submit",
          );
          if (submit?.matches(':disabled, [aria-disabled="true"]')) return;
          form.requestSubmit(submit ?? undefined);
        });
      }}
    />
  );
}

export function insertComposerText(
  field: HTMLTextAreaElement | null,
  text: string,
  update: (value: string) => void,
) {
  if (!field || !field.isConnected || field.matches(":disabled") || field.readOnly || !text) return;
  const { selectionStart: start, selectionEnd: end, value, maxLength } = field;
  if (maxLength >= 0 && value.length - (end - start) + text.length > maxLength) return;
  field.focus({ preventScroll: true });
  if (!field.matches(":focus") || field.value !== value) return;
  field.setSelectionRange(start, end);
  // Native insertion preserves browser undo where supported. https://developer.mozilla.org/en-US/docs/Web/API/Document/execCommand
  if (field.ownerDocument.execCommand?.("insertText", false, text)) return;
  field.setRangeText(text, start, end, "end");
  update(field.value);
}
