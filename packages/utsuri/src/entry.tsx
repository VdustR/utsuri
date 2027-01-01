import { isoDay, type CalendarDay } from "./international.js";
import { useI18n } from "./localization.js";
import { commitEnter } from "./input-intelligence.js";
import { reorderRef } from "./optics/flip.js";
import { Swap } from "./swap.js";
import { Button as BaseButton } from "@base-ui/react/button";
import { Icon } from "./icons/react.js";
import { Input } from "@base-ui/react/input";
import { useImperativeHandle, useId, useRef, useState, type CSSProperties, type Ref } from "react";
import { useDisabled } from "./disabled.js";
import { useFormReset } from "./form-reset.js";
import { useMergedRefs } from "./merge-refs.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

interface EntryProps {
  ref?: Ref<HTMLFieldSetElement>;
  className?: string;
  style?: CSSProperties;
  label: string;
  name: string;
  disabled?: boolean;
}

export type DateRange = { start: string; end: string };

export interface DateRangeFieldProps extends EntryProps {
  startLabel?: string;
  endLabel?: string;
  min?: CalendarDay;
  max?: CalendarDay;
  required?: boolean;
  defaultValue?: Record<keyof DateRange, CalendarDay>;
  value?: Record<keyof DateRange, CalendarDay>;
  onValueChange?: (range: DateRange) => void;
  orderError?: string;
}

export function DateRangeField({
  ref,
  className,
  style,
  name,
  label,
  startLabel,
  endLabel,
  min,
  max,
  defaultValue = { start: "", end: "" },
  value,
  onValueChange,
  required,
  disabled,
  orderError,
}: DateRangeFieldProps) {
  const { text } = useI18n();
  startLabel ??= text("startDate");
  endLabel ??= text("endDate");
  orderError ??= text("order");
  const [local, setLocal] = useState(defaultValue);
  const source = value ?? local;
  const range = { start: source.start && isoDay(source.start), end: source.end && isoDay(source.end) };
  min = min && isoDay(min);
  max = max && isoDay(max);
  const root = useFormReset<HTMLFieldSetElement>(() => setLocal(defaultValue));
  const mergedRoot = useMergedRefs(root, ref);
  const inactive = useDisabled(disabled);
  const errorId = useId();
  const reversed = !inactive && range.end !== "" && range.end < range.start;
  const update = (part: keyof DateRange, date: string) => {
    const next = { ...range, [part]: date };
    if (value === undefined) setLocal(next);
    onValueChange?.(next);
  };
  return (
    <fieldset
      className={className ? `ut-fieldset ${className}` : "ut-fieldset"}
      style={style}
      ref={mergedRoot}
      disabled={inactive}
    >
      <legend className="ut-field-label">{label}</legend>
      <div className="ut-control-row">
        {(["start", "end"] as const).map((part) => (
          <label key={part} className="ut-field">
            <span className="ut-field-label">{part === "start" ? startLabel : endLabel}</span>
            <Input
              type="date"
              name={name + "." + part}
              className="ut-input"
              required={required}
              value={range[part]}
              disabled={inactive}
              max={max}
              min={part === "end" && range.start && (!min || range.start > min) ? range.start : min}
              aria-invalid={(part === "end" && reversed) || undefined}
              aria-describedby={part === "end" && reversed ? errorId : undefined}
              onChange={(event) => update(part, event.currentTarget.value)}
            />
          </label>
        ))}
      </div>
      <Swap className="ut-field-error" reserve={[orderError]}>
        {reversed && (
          <span role="alert" id={errorId}>
            {orderError}
          </span>
        )}
      </Swap>
    </fieldset>
  );
}

export interface TagInputProps extends EntryProps {
  defaultValue?: readonly string[];
  value?: readonly string[];
  onValueChange?: (tags: string[]) => void;
  addLabel?: string;
  undoLabel?: string;
  undoPasteLabel?: string;
  removeLabel?: (tag: string) => string;
  duplicateMessage?: string;
}

export function uniqueTags(tags: readonly string[]) {
  return [...new Set(tags.map((tag) => tag.trim().normalize()).filter(Boolean))];
}

export function TagInput({
  ref,
  className,
  style,
  label,
  name,
  disabled,
  defaultValue = [],
  value,
  onValueChange,
  addLabel,
  undoPasteLabel,
  undoLabel,
  removeLabel,
  duplicateMessage,
}: TagInputProps) {
  const { text } = useI18n();
  addLabel ??= text("add");
  undoPasteLabel ??= text("undoPaste");
  undoLabel ??= text("undoRemoval");
  if (!duplicateMessage?.trim()) duplicateMessage = text("duplicate");
  removeLabel ??= (tag) => text("removeTag", tag);
  const inactive = useDisabled(disabled);
  const [local, setLocal] = useState(() => uniqueTags(defaultValue));
  const tags = value === undefined ? local : uniqueTags(value);
  const composing = useRef(false);
  const [edit, setEdit] = useState<{ before: string[]; after: string[]; paste?: boolean }>();
  const canUndo =
    edit && edit.after.length === tags.length && edit.after.every((tag, index) => tags[index] === tag);
  useIsomorphicLayoutEffect(() => {
    if (edit && !canUndo) setEdit(undefined);
  }, [edit, canUndo]);
  const [draft, setDraft] = useState("");
  const [duplicate, setDuplicate] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const root = useFormReset<HTMLFieldSetElement>(() => {
    setEdit(undefined);
    composing.current = false;
    setLocal(uniqueTags(defaultValue));
    setDraft("");
    setDuplicate(false);
  });
  const mergedRoot = useMergedRefs(root, ref);
  const update = (next: string[]) => {
    if (value === undefined) setLocal(next);
    setDuplicate(false);
    input.current?.focus();
    onValueChange?.(next);
  };
  const add = () => {
    const tag = draft.trim().normalize();
    if (!tag || inactive) return;
    if (tags.includes(tag)) {
      setDuplicate(true);
      input.current?.select();
      return;
    }
    setDraft("");
    setEdit(undefined);
    update([...tags, tag]);
  };
  return (
    <fieldset
      className={className ? `ut-fieldset ${className}` : "ut-fieldset"}
      style={style}
      ref={mergedRoot}
      disabled={inactive}
    >
      <legend className="ut-field-label">{label}</legend>
      {tags.length > 0 && (
        <ul ref={reorderRef} className="ut-control-row">
          {tags.map((tag) => (
            <li key={tag} className="ut-tag">
              <input type="hidden" name={name} value={tag} />
              <bdi>{tag}</bdi>
              <BaseButton
                className="ut-tag-remove"
                aria-label={removeLabel(tag)}
                disabled={inactive}
                onClick={() => {
                  const after = tags.filter((item) => item !== tag);
                  setEdit({ before: tags, after });
                  update(after);
                }}
              >
                <Icon name="x" size="sm" />
              </BaseButton>
            </li>
          ))}
        </ul>
      )}
      <div className="ut-control-row">
        <Input
          className="ut-input"
          aria-label={label}
          ref={input}
          disabled={inactive}
          value={draft}
          aria-invalid={duplicate || undefined}
          aria-describedby={duplicate ? errorId : undefined}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
            setDuplicate(false);
          }}
          enterKeyHint="done"
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={() => {
            composing.current = false;
          }}
          onBlur={() => {
            composing.current = false;
          }}
          onKeyDown={(event) => {
            if (!composing.current) commitEnter(event, add);
          }}
          onPaste={(event) => {
            if (event.defaultPrevented || composing.current || inactive || event.currentTarget.value) return;
            const text = event.clipboardData.getData("text/plain");
            if (!/[\r\n\t]/.test(text)) return;
            const parts = text.split(/[\r\n\t]+/).filter((part) => part.trim());
            if (parts.length < 2) return;
            event.preventDefault();
            const after = uniqueTags([...tags, ...parts]);
            if (after.length === tags.length) {
              setDuplicate(true);
              return;
            }
            setEdit({ before: tags, after, paste: true });
            update(after);
          }}
        />
        <BaseButton className="ut-btn" disabled={inactive || !draft.trim()} onClick={add}>
          {addLabel}
        </BaseButton>
      </div>
      {canUndo && (
        <div className="ut-control-row">
          <BaseButton
            className="ut-btn"
            data-variant="ghost"
            disabled={inactive}
            onClick={() => {
              if (!edit || !canUndo) return;
              setEdit(undefined);
              update(edit.before);
            }}
          >
            <Swap stateKey={!!edit?.paste} labels={{ true: undoPasteLabel, false: undoLabel }} />
          </BaseButton>
        </div>
      )}
      <Swap className="ut-field-error" reserve={[duplicateMessage]}>
        {duplicate && (
          <span role="alert" id={errorId}>
            {duplicateMessage}
          </span>
        )}
      </Swap>
    </fieldset>
  );
}

export interface FileDropZoneProps extends EntryProps {
  multiple?: boolean;
  accept?: string;
  maxBytes?: number;
  onFilesChange?: (files: File[]) => void;
  browseLabel?: string;
  clearLabel?: string;
  sizeError?: string;
  multipleError?: string;
  typeError?: string;
}

export function matchesAccept(file: Pick<File, "name" | "type">, accept?: string): boolean {
  if (!accept?.trim()) return true;
  const tokens = accept
    .split(",")
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  if (!tokens.length) return true;
  const name = file.name.toLowerCase();
  const mime = (file.type.split(";")[0] ?? "").trim().toLowerCase();
  return tokens.some((token) => {
    if (token === "*/*") return true;
    if (token.startsWith(".")) return token.length > 1 && name.endsWith(token);
    if (token.endsWith("/*")) return mime !== "" && mime.startsWith(token.slice(0, -1));
    return mime !== "" && mime === token;
  });
}

export function FileDropZone(props: FileDropZoneProps) {
  return <FilePicker {...props} />;
}

export interface UploadQueueHandle {
  enqueue(files: readonly File[]): void;
  focus(): void;
}

export function FilePicker({
  ref,
  className,
  style,
  label,
  name,
  disabled,
  onBatch,
  batchRef,
  multiple = false,
  accept,
  maxBytes,
  onFilesChange,
  browseLabel,
  clearLabel,
  sizeError,
  multipleError,
  typeError,
}: Omit<FileDropZoneProps, "name"> & {
  name?: string;
  onBatch?: (files: File[]) => void;
  batchRef?: React.Ref<UploadQueueHandle>;
}) {
  const { text, locale } = useI18n();
  browseLabel ??= text("browse");
  clearLabel ??= text("clear");
  if (!sizeError?.trim()) sizeError = text("sizeError");
  if (!multipleError?.trim()) multipleError = text("multipleError");
  if (!typeError?.trim()) typeError = text("typeError");
  const inactive = useDisabled(disabled);
  const picker = useRef<HTMLInputElement>(null);
  const browse = useRef<HTMLButtonElement>(null);
  const [dragging, setDragging] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [issue, setIssue] = useState<"multiple" | "type" | "size">();
  const error =
    issue === "multiple"
      ? multipleError
      : issue === "type"
        ? typeError
        : issue === "size"
          ? sizeError
          : undefined;
  const status = useId();
  const root = useFormReset<HTMLFieldSetElement>(() => {
    setFiles([]);
    setIssue(undefined);
    onFilesChange?.([]);
  });
  const mergedRoot = useMergedRefs(root, ref);
  useImperativeHandle(batchRef, () => ({
    enqueue: (files) => {
      if (files.length) select(files);
    },
    focus: () => browse.current?.focus(),
  }));
  const select = (list: FileList | readonly File[] | null) => {
    const input = picker.current;
    if (!input || inactive) return;
    const next = Array.from(list ?? []);
    const rejection =
      !multiple && next.length > 1
        ? "multiple"
        : accept?.trim() && next.some((file) => !matchesAccept(file, accept))
          ? "type"
          : maxBytes !== undefined && next.some((file) => file.size > maxBytes)
            ? "size"
            : undefined;
    if (onBatch || rejection || !list) input.value = "";
    else if (list instanceof FileList && list !== input.files) input.files = list;
    const accepted = rejection ? [] : next;
    setIssue(rejection);
    if (onBatch) {
      if (accepted.length) onBatch(accepted);
      return;
    }
    setFiles(accepted);
    onFilesChange?.(accepted);
  };
  return (
    <fieldset
      ref={mergedRoot}
      className={className ? `ut-drop-zone ${className}` : "ut-drop-zone"}
      style={style}
      disabled={inactive}
      data-dragging={(!inactive && dragging) || undefined}
      onDragOver={(event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = inactive ? "none" : "copy";
        setDragging(!inactive && event.dataTransfer.types.includes("Files"));
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        if (event.dataTransfer.files.length) select(event.dataTransfer.files);
      }}
    >
      <legend className="ut-field-label">{label}</legend>
      <input
        hidden
        type="file"
        name={name}
        multiple={multiple}
        accept={accept}
        ref={picker}
        disabled={inactive}
        onChange={(event) => select(event.currentTarget.files)}
      />
      <div className="ut-control-row">
        <BaseButton
          ref={browse}
          className="ut-btn"
          aria-describedby={status}
          disabled={inactive}
          onClick={() => picker.current?.click()}
        >
          {browseLabel}
        </BaseButton>
        {!onBatch && (
          <BaseButton
            className="ut-btn"
            data-variant="ghost"
            disabled={inactive || !files.length}
            onClick={() => {
              select(null);
              browse.current?.focus();
            }}
          >
            {clearLabel}
          </BaseButton>
        )}
      </div>
      <div id={status} role="status" className={error ? "ut-field-error" : "ut-field-hint"}>
        <Swap
          reserve={[
            multiple ? "" : multipleError,
            accept?.trim() ? typeError : "",
            maxBytes == null ? "" : sizeError,
          ]}
        >
          {error || new Intl.ListFormat(locale).format(files.map((file) => file.name))}
        </Swap>
      </div>
    </fieldset>
  );
}
