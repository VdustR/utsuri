import { useI18n } from "./localization.js";
import { reorderRef } from "./optics/flip.js";
import { Swap } from "./swap.js";
import PQueue from "p-queue";
import { useImperativeHandle, useEffect, useRef, useState } from "react";
import { Button } from "@base-ui/react/button";
import { FilePicker, type UploadQueueHandle } from "./entry.js";
import { useDisabled } from "./disabled.js";
import { Progress } from "./progress.js";

export type UploadStatus = "pending" | "queued" | "uploading" | "complete" | "failed" | "canceled";
export interface UploadItem {
  id: number;
  file: File;
  status: UploadStatus;
  progress: number;
  error?: unknown;
}

export type UploadHandler = (
  file: File,
  context: {
    signal: AbortSignal;
    onProgress: (percent: number) => void;
  },
) => Promise<void>;

export class UploadScheduler {
  private queue = new PQueue();
  private nextId = 0;
  private items = new Map<number, UploadItem>();
  private attempts = new Map<number, AbortController>();

  constructor(private publish: (items: UploadItem[]) => void) {}

  configure(concurrency: number, disabled: boolean) {
    if (!Number.isSafeInteger(concurrency) || concurrency < 1)
      throw new RangeError("Expected a positive upload concurrency");
    if (disabled) this.queue.pause();
    this.queue.concurrency = concurrency;
    if (!disabled) this.queue.start();
  }

  private update(item: UploadItem) {
    this.items.set(item.id, item);
    this.publish([...this.items.values()]);
  }

  add(files: File[], upload?: UploadHandler) {
    for (const file of files) {
      const id = this.nextId++;
      this.update({ id, file, status: "pending", progress: 0 });
      if (upload) this.start(id, upload);
    }
  }

  start(id: number, upload: UploadHandler) {
    const item = this.items.get(id);
    if (!item || item.status === "complete" || this.attempts.has(id)) return;
    const attempt = new AbortController();
    const { signal } = attempt;
    this.attempts.set(id, attempt);
    const current = () => this.attempts.get(id) === attempt;
    const next = { id, file: item.file, progress: 0 };
    this.update({ ...next, status: "queued" });
    const onProgress = (percent: number) => {
      if (!current() || !Number.isFinite(percent)) return;
      const progress = Math.min(100, Math.max(0, Math.round(percent)));
      if (progress <= next.progress) return;
      next.progress = progress;
      this.update({ ...next, status: "uploading" });
    };
    const finish = (outcome: Pick<UploadItem, "status" | "error">) => {
      if (!current()) return;
      this.attempts.delete(id);
      this.update({ ...next, ...outcome, progress: outcome.status === "complete" ? 100 : next.progress });
    };
    void this.queue
      .add(
        async () => {
          this.update({ ...next, status: "uploading" });
          await upload(item.file, { signal, onProgress });
        },
        { signal },
      )
      .then(
        () => finish({ status: "complete" }),
        (error) => finish({ status: "failed", error }),
      );
  }

  cancel(id: number) {
    const item = this.items.get(id);
    const attempt = this.attempts.get(id);
    if (!attempt || !item) return;
    this.attempts.delete(id);
    attempt.abort();
    this.update({ ...item, status: "canceled" });
  }

  remove(id: number) {
    if (this.attempts.has(id)) return;
    if (this.items.delete(id)) this.publish([...this.items.values()]);
  }

  dispose() {
    this.queue.pause();
    for (const attempt of this.attempts.values()) attempt.abort();
    this.attempts.clear();
    this.items.clear();
    this.queue.clear();
  }
}

const keys = [
  "pending",
  "queued",
  "uploading",
  "complete",
  "failed",
  "canceled",
  "retry",
  "cancel",
  "remove",
  "start",
  "browse",
  "sizeError",
  "typeError",
] as const;

export interface UploadQueueProps {
  ref?: React.Ref<UploadQueueHandle>;
  className?: string;
  style?: React.CSSProperties;
  label: string;
  upload: UploadHandler;
  concurrency?: number;
  accept?: string;
  maxBytes?: number;
  autoStart?: boolean;
  disabled?: boolean;
  labels?: Partial<Record<(typeof keys)[number], string>>;
  typeError?: string;
  onChange?: (items: readonly Readonly<UploadItem>[]) => void;
  formatError?: (error: unknown) => string;
}

export function UploadQueue({
  ref,
  className,
  style,
  label,
  upload,
  concurrency = 3,
  accept,
  maxBytes,
  autoStart = true,
  disabled,
  labels,
  typeError,
  onChange,
  formatError,
}: UploadQueueProps) {
  const picker = useRef<UploadQueueHandle>(null);
  useImperativeHandle(
    ref,
    () => ({
      enqueue: (files) => picker.current?.enqueue(files),
      focus: () => picker.current?.focus(),
    }),
    [],
  );
  const inactive = useDisabled(disabled);
  const { text } = useI18n();
  const copy = Object.fromEntries(keys.map((key) => [key, labels?.[key] ?? text(key)])) as Record<
    (typeof keys)[number],
    string
  >;
  const [items, setItems] = useState<UploadItem[]>([]);
  const [focusedAction, setFocusedAction] = useState<number>();
  const listener = useRef(onChange);
  useEffect(() => {
    listener.current = onChange;
  }, [onChange]);
  const [scheduler] = useState(
    () =>
      new UploadScheduler((rows) => {
        setItems(rows);
        listener.current?.(rows.map((row) => ({ ...row })));
      }),
  );
  useEffect(() => () => scheduler.dispose(), [scheduler]);
  useEffect(() => scheduler.configure(concurrency, inactive), [scheduler, concurrency, inactive]);
  const actions = { start: copy.start, cancel: copy.cancel, retry: copy.retry };
  const statuses = {
    pending: copy.pending,
    queued: copy.queued,
    uploading: copy.uploading,
    failed: copy.failed,
    complete: copy.complete,
    canceled: copy.canceled,
  };
  return (
    <div className={className ? `ut-upload ${className}` : "ut-upload"} style={style}>
      <FilePicker
        batchRef={picker}
        label={label}
        multiple
        accept={accept}
        maxBytes={maxBytes}
        disabled={inactive}
        browseLabel={copy.browse}
        sizeError={copy.sizeError}
        typeError={typeError ?? copy.typeError}
        onBatch={(files) => scheduler.add(files, autoStart ? upload : undefined)}
      />
      <ul ref={reorderRef} aria-label={label}>
        {items.map(({ id, file, status, progress, error }) => {
          const busy = status === "uploading" || status === "queued";
          const primary = busy ? "cancel" : status === "pending" ? "start" : "retry";
          const complete = status === "complete";
          const transferFocus = complete && focusedAction === id && !inactive;
          return (
            <li key={id}>
              <Progress label={file.name} value={progress} />
              <div className="ut-control-row">
                <span role="status" className={status === "failed" ? "ut-field-error" : "ut-field-hint"}>
                  <span className="ut-sr-only">{file.name} </span>
                  {status === "failed" && formatError ? (
                    <Swap reserve={Object.values(statuses)}>{formatError(error)}</Swap>
                  ) : (
                    <Swap stateKey={status} labels={statuses} />
                  )}
                </span>
                <Button
                  className="ut-btn"
                  data-variant="ghost"
                  aria-label={actions[primary] + " " + file.name}
                  onFocus={() => setFocusedAction(id)}
                  onBlur={() => setFocusedAction(undefined)}
                  style={{ visibility: complete && !transferFocus ? "hidden" : undefined }}
                  disabled={inactive || (complete && !transferFocus)}
                  onClick={() => (busy ? scheduler.cancel(id) : scheduler.start(id, upload))}
                >
                  <Swap stateKey={primary} labels={actions} />
                </Button>
                <Button
                  className="ut-btn"
                  data-variant="ghost"
                  ref={transferFocus ? (button) => button?.focus() : undefined}
                  aria-label={copy.remove + " " + file.name}
                  style={{ visibility: busy ? "hidden" : undefined }}
                  disabled={inactive || busy}
                  onClick={(event) => {
                    const row = event.currentTarget.closest("li");
                    const action = (sibling?: Element | null) =>
                      sibling?.querySelector<HTMLButtonElement>("button:enabled");
                    const next = action(row?.nextElementSibling) ?? action(row?.previousElementSibling);
                    scheduler.remove(id);
                    if (next) next.focus();
                    else picker.current?.focus();
                  }}
                >
                  {copy.remove}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
