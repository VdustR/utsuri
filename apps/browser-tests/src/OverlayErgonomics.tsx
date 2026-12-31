import { useCallback, useRef, useState } from "react";
import {
  Button,
  ButtonGroup,
  Dialog,
  Icon,
  Popover,
  ToastViewport,
  Tooltip,
  type IncomingNotification,
} from "utsuri";

declare global {
  interface Window {
    __overlayErgonomics?: {
      resolveConfirm?: (value: boolean | void) => void;
      rejectConfirm?: (reason: unknown) => void;
      emitToast?: (event: unknown) => void;
      toastActionClicks: number;
      confirmAttempts: number;
    };
  }
}

export function OverlayErgonomics() {
  const [copyClicks, setCopyClicks] = useState(0);
  const [dialogStatus, setDialogStatus] = useState("idle");
  const [confirmMode, setConfirmMode] = useState<"sync-false" | "async">("sync-false");
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [toastActionLog, setToastActionLog] = useState("none");
  const listeners = useRef(new Set<(event: IncomingNotification) => void>());

  if (typeof window !== "undefined" && !window.__overlayErgonomics) {
    window.__overlayErgonomics = {
      toastActionClicks: 0,
      confirmAttempts: 0,
    };
  }

  const subscribe = useCallback((receive: (event: IncomingNotification) => void) => {
    listeners.current.add(receive);
    if (window.__overlayErgonomics) {
      window.__overlayErgonomics.emitToast = (event: unknown) => {
        for (const fn of listeners.current) fn(event as IncomingNotification);
      };
    }
    return () => {
      listeners.current.delete(receive);
    };
  }, []);

  const triggerToast = (tone: "info" | "success" | "warning" | "danger", withAction: boolean) => {
    const id = `${tone}-${Date.now()}-${Math.random()}`;
    const event: IncomingNotification = {
      kind: "notification",
      origin: "external",
      id,
      sourceId: "remote-peer",
      tone,
      title: `Tone ${tone}`,
      description: `Incoming ${tone} notification`,
      action: withAction
        ? {
            label: "Open thread",
            onClick: () => {
              if (window.__overlayErgonomics) window.__overlayErgonomics.toastActionClicks++;
              setToastActionLog(`clicked:${tone}`);
            },
          }
        : undefined,
    };
    for (const fn of listeners.current) fn(event);
  };

  return (
    <div id="overlay-ergonomics" className="fixture-stack" style={{ padding: 24 }}>
      <ToastViewport clientId="overlay-client" subscribe={subscribe} />

      <section id="tooltip-section" className="fixture-row">
        <ButtonGroup aria-label="Interactive tooltip toolbar">
          <Tooltip content="Copy CSS variables" side="bottom" delay={0}>
            <Button
              id="tooltip-copy-btn"
              variant="ghost"
              aria-label="Copy CSS"
              onClick={() => setCopyClicks((c) => c + 1)}
            >
              <Icon name="copy" size="sm" />
            </Button>
          </Tooltip>
          <Tooltip content="Download tokens" delay={0}>
            <Button id="tooltip-icon-only-btn" variant="ghost" onClick={() => setCopyClicks((c) => c + 10)}>
              <Icon name="download-simple" size="sm" />
            </Button>
          </Tooltip>
        </ButtonGroup>
        <Tooltip content="Shortcut hint" delay={0}>
          <Button id="tooltip-text-btn" onClick={() => setCopyClicks((c) => c + 100)}>
            Keyboard shortcut
          </Button>
        </Tooltip>
        <output id="tooltip-clicks">{copyClicks}</output>
      </section>

      <section id="dialog-section" className="fixture-row">
        <button type="button" id="mode-sync-false" onClick={() => setConfirmMode("sync-false")}>
          Sync False
        </button>
        <button type="button" id="mode-async" onClick={() => setConfirmMode("async")}>
          Async Mode
        </button>
        <Dialog
          trigger="Open Confirm Dialog"
          triggerVariant="warning"
          title="Confirm workflow"
          description="Tests cancelable and async confirm."
          confirmLabel="Confirm Action"
          onConfirm={() => {
            if (window.__overlayErgonomics) window.__overlayErgonomics.confirmAttempts++;
            if (confirmMode === "sync-false") {
              setDialogStatus("blocked-sync");
              return false;
            }
            setDialogStatus("pending");
            return new Promise<boolean | void>((resolve, reject) => {
              if (window.__overlayErgonomics) {
                window.__overlayErgonomics.resolveConfirm = (v) => {
                  setDialogStatus(v === false ? "resolved-false" : "resolved-ok");
                  resolve(v);
                };
                window.__overlayErgonomics.rejectConfirm = (err) => {
                  setDialogStatus("rejected");
                  reject(err);
                };
              }
            });
          }}
        >
          <p>Dialog body content</p>
        </Dialog>

        <Dialog
          trigger="Open Footerless Sheet"
          presentation="sheet"
          title="Sheet without footer"
          footer={null}
        >
          <p>No default actions bar.</p>
        </Dialog>
        <output id="dialog-status">{dialogStatus}</output>
      </section>

      <section id="popover-section" className="fixture-row">
        <button type="button" id="popover-external-open" onClick={() => setPopoverOpen(true)}>
          Open Controlled Popover
        </button>
        <Popover
          open={popoverOpen}
          onOpenChange={setPopoverOpen}
          trigger="Compact Popover"
          triggerVariant="primary"
          triggerClassName="ut-btn custom-pop-trigger"
          triggerAriaLabel="Compact filter trigger"
          showClose={false}
          side="right"
          align="start"
        >
          <p id="compact-popover-body">Titleless compact popover content</p>
        </Popover>
        <output id="popover-state">{String(popoverOpen)}</output>
      </section>

      <section id="toast-section" className="fixture-row">
        <button type="button" id="emit-warning-toast" onClick={() => triggerToast("warning", true)}>
          Emit Warning Toast
        </button>
        <button type="button" id="emit-danger-toast" onClick={() => triggerToast("danger", false)}>
          Emit Danger Toast
        </button>
        <output id="toast-action-log">{toastActionLog}</output>
      </section>
    </div>
  );
}
