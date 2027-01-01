import { useI18n } from "./localization.js";
import { reorderRef } from "./optics/flip.js";
import { Swap } from "./swap.js";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from "react";
import { Toast as BaseToast } from "@base-ui/react/toast";
import { Icon } from "./icons/react.js";

export interface InlineFeedbackProps {
  ref?: Ref<HTMLSpanElement>;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  error?: boolean;
  reserve?: readonly string[];
}

export function InlineFeedback({ ref, className, style, children, error, reserve }: InlineFeedbackProps) {
  const baseClass = error ? "ut-feedback ut-field-error" : "ut-feedback ut-field-hint";
  return (
    <span
      ref={ref}
      role="status"
      aria-atomic="true"
      className={className ? `${baseClass} ${className}` : baseClass}
      style={style}
    >
      {reserve ? <Swap reserve={reserve}>{children}</Swap> : children}
    </span>
  );
}

type Messages<T> = {
  pending: string;
  slow?: string;
  success: string | ((result: T) => string);
  error: string | ((reason: unknown) => string);
};
type Wait = "quiet" | "waiting" | "slow";

export const UTSURI_PENDING = Object.freeze({ revealMs: 200, slowMs: 3000 });

export function usePendingIndicator(pending: boolean, key: string | number = 0) {
  const [stage, setStage] = useState<{ key: string | number; wait: Wait }>();
  useEffect(() => {
    if (!pending) {
      setStage(undefined);
      return;
    }
    const reveal = setTimeout(() => setStage({ key, wait: "waiting" }), UTSURI_PENDING.revealMs);
    const slow = setTimeout(() => setStage({ key, wait: "slow" }), UTSURI_PENDING.slowMs);
    return () => {
      clearTimeout(reveal);
      clearTimeout(slow);
    };
  }, [pending, key]);
  return !pending ? "idle" : stage?.key === key ? stage.wait : "quiet";
}

type ActionState =
  | { phase: "idle" | "success" | "error"; message: string }
  | { phase: "pending"; messages: Pick<Messages<unknown>, "pending" | "slow">; id: number };

export function useActionFeedback(reserve?: readonly string[]) {
  const { copyLabels } = useI18n();
  const revision = useRef(0);
  const active = useRef<AbortController | null>(null);
  const [state, setState] = useState<ActionState>({ phase: "idle", message: "" });
  const invalidate = useCallback(() => {
    const previous = active.current;
    active.current = null;
    previous?.abort();
  }, []);
  useEffect(() => invalidate, [invalidate]);

  const clear = useCallback(() => {
    invalidate();
    setState({ phase: "idle", message: "" });
  }, [invalidate]);
  const report = useCallback(
    (message: string, error = false) => {
      invalidate();
      setState({ phase: error ? "error" : "success", message });
    },
    [invalidate],
  );
  const run = useCallback(
    async <T,>(action: (signal: AbortSignal) => Promise<T>, messages: Messages<T>) => {
      invalidate();
      const controller = new AbortController();
      active.current = controller;
      setState({ phase: "pending", messages, id: ++revision.current });
      let result: T;
      try {
        result = await action(controller.signal);
      } catch (reason) {
        if (controller.signal.aborted) return false;
        active.current = null;
        setState({
          phase: "error",
          message: typeof messages.error === "string" ? messages.error : messages.error(reason),
        });
        return false;
      }
      if (controller.signal.aborted) return false;
      active.current = null;
      setState({
        phase: "success",
        message: typeof messages.success === "string" ? messages.success : messages.success(result),
      });
      return true;
    },
    [invalidate],
  );
  const pending = state.phase === "pending";
  const wait = usePendingIndicator(pending, pending ? state.id : 0);
  const message = !pending
    ? state.message
    : wait === "quiet"
      ? ""
      : wait === "slow"
        ? (state.messages.slow ?? state.messages.pending)
        : state.messages.pending;
  const copy = useCallback(
    (value: string, success = copyLabels.success) =>
      run(() => navigator.clipboard.writeText(value), {
        ...copyLabels,
        success,
      }),
    [run, copyLabels],
  );
  return {
    phase: state.phase,
    message,
    pending,
    wait,
    report,
    clear,
    run,
    copy,
    feedback: (
      <InlineFeedback reserve={reserve} error={state.phase === "error"}>
        {message}
      </InlineFeedback>
    ),
  };
}

export interface IncomingNotification {
  kind: "notification";
  origin: "external";
  id: string;
  sourceId: string;
  title: string;
  description?: string;
  tone?: "info" | "success" | "warning" | "danger";
  action?: { label: string; onClick: () => void };
  requestId?: never;
}

export interface ToastViewportProps {
  clientId: string;
  subscribe: (receive: (event: IncomingNotification) => void) => () => void;
}

function nonempty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

const NOTIFICATION_TONES = new Set(["info", "success", "warning", "danger"]);

export function acceptsNotification(event: unknown, clientId: string): event is IncomingNotification {
  if (!event || typeof event !== "object" || !nonempty(clientId)) return false;
  const e = event as Record<string, unknown>;
  const validTone = e.tone === undefined || (typeof e.tone === "string" && NOTIFICATION_TONES.has(e.tone));
  const validAction =
    e.action === undefined ||
    (typeof e.action === "object" &&
      e.action !== null &&
      nonempty((e.action as Record<string, unknown>).label) &&
      typeof (e.action as Record<string, unknown>).onClick === "function");
  return (
    e.kind === "notification" &&
    e.origin === "external" &&
    e.requestId === undefined &&
    nonempty(e.sourceId) &&
    e.sourceId.trim() !== clientId.trim() &&
    nonempty(e.id) &&
    nonempty(e.title) &&
    (e.description === undefined || typeof e.description === "string") &&
    validTone &&
    validAction
  );
}

function toastToneIcon(type: string | undefined) {
  switch (type) {
    case "success":
      return "check-circle" as const;
    case "warning":
      return "warning" as const;
    case "danger":
      return "warning-circle" as const;
    default:
      return "info" as const;
  }
}

function Notifications({ clientId, subscribe }: ToastViewportProps) {
  const { text, portal } = useI18n();
  const { toasts, add, close } = BaseToast.useToastManager();
  const seen = useRef(new Set<string>());
  useEffect(() => {
    let active = true;
    const unsubscribe = subscribe((event) => {
      if (!active || !acceptsNotification(event, clientId)) return;
      const key = JSON.stringify([event.sourceId.trim(), event.id.trim()]);
      const recent = seen.current;
      if (recent.has(key)) return;
      recent.add(key);
      if (recent.size > 256) recent.delete(recent.values().next().value!);
      let toastId = "";
      toastId = add({
        type: event.tone ?? "info",
        title: event.title,
        description: event.description,
        priority: "low",
        actionProps: event.action
          ? {
              children: event.action.label,
              onClick: () => {
                event.action?.onClick();
                if (toastId) close(toastId);
              },
            }
          : undefined,
      });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [add, clientId, close, subscribe]);
  return (
    <BaseToast.Portal {...portal}>
      <BaseToast.Viewport ref={reorderRef} className="ut-toast-viewport" aria-label={text("notifications")}>
        {toasts.map((t) => (
          <BaseToast.Root key={t.id} toast={t} className="ut-toast" data-type={t.type}>
            <span className="ut-toast-icon" aria-hidden="true">
              <Icon name={toastToneIcon(t.type)} size="sm" />
            </span>
            <div className="ut-toast-body">
              <BaseToast.Title className="ut-toast-title" />
              <BaseToast.Description className="ut-toast-desc" />
            </div>
            <div className="ut-toast-actions">
              <BaseToast.Action className="ut-btn ut-toast-action" />
              <BaseToast.Close className="ut-btn" data-variant="ghost" aria-label={text("dismiss")}>
                <Icon name="x" size="sm" />
              </BaseToast.Close>
            </div>
          </BaseToast.Root>
        ))}
      </BaseToast.Viewport>
    </BaseToast.Portal>
  );
}

export function ToastViewport(props: ToastViewportProps) {
  return (
    <BaseToast.Provider key={props.clientId}>
      <Notifications {...props} />
    </BaseToast.Provider>
  );
}
