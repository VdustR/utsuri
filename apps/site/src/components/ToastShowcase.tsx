import { useCallback, useRef, useState } from "react";
import {
  Button,
  Checkbox,
  CopyButton,
  InlineFeedback,
  Swap,
  ToastViewport,
  useActionFeedback,
  type IncomingNotification,
} from "utsuri";

export function ToastShowcase() {
  const action = useActionFeedback(["Offline. Reconnect and retry.", "Demo saved.", "Saving…"]);
  const [offline, setOffline] = useState(false);
  const [inboxAction, setInboxAction] = useState("");
  const listeners = useRef(new Set<(event: IncomingNotification) => void>());
  const seq = useRef(0);

  const subscribe = useCallback((receive: (event: IncomingNotification) => void) => {
    listeners.current.add(receive);
    return () => {
      listeners.current.delete(receive);
    };
  }, []);

  const emitIncoming = (payload: Omit<IncomingNotification, "kind" | "origin" | "id" | "requestId">) => {
    const event: IncomingNotification = {
      kind: "notification",
      origin: "external",
      id: `demo-${++seq.current}`,
      ...payload,
    };
    for (const receive of listeners.current) receive(event);
  };

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <ToastViewport clientId="catalog-demo" subscribe={subscribe} />
      <section>
        <h3 className="ut-display site-example-title">Feedback at the control</h3>
        <div className="site-row">
          <code>var(--ut-link)</code>
          <CopyButton value="var(--ut-link)" label="Copy token" />
        </div>
      </section>
      <section>
        <h3 className="ut-display site-example-title">Keep a failed action available</h3>
        <div className="site-row">
          <Checkbox
            label="Simulate an offline save"
            checked={offline}
            onCheckedChange={(value) => {
              setOffline(value);
              action.clear();
            }}
          />
          <Button
            pending={action.pending}
            onClick={() =>
              void action.run(
                async (signal) => {
                  await new Promise<void>((resolve, reject) => {
                    const timer = setTimeout(resolve, 450);
                    signal.addEventListener(
                      "abort",
                      () => {
                        clearTimeout(timer);
                        reject(signal.reason);
                      },
                      { once: true },
                    );
                  });
                  if (offline) throw new Error("Offline");
                },
                { pending: "Saving…", success: "Demo saved.", error: "Offline. Reconnect and retry." },
              )
            }
          >
            <Swap stateKey={action.phase === "error"} labels={{ true: "Retry", false: "Save" }} />
          </Button>
        </div>
        {action.feedback}
      </section>
      <section style={{ display: "grid", gap: 10 }}>
        <h3 className="ut-display site-example-title">Incoming events</h3>
        <p>
          Show a brief notification for an unsolicited update outside the current view. Keep it in the inbox.
          A server response to your save still belongs beside Save.
        </p>
        <div className="site-row" style={{ flexWrap: "wrap" }}>
          <Button
            onClick={() =>
              emitIncoming({
                sourceId: "teammate-mika",
                tone: "info",
                title: "Mika mentioned you",
                description: "Design review · Contrast tokens",
                action: {
                  label: "Open thread",
                  onClick: () => setInboxAction("Opened thread: Design review."),
                },
              })
            }
          >
            Simulate incoming mention
          </Button>
          <Button
            onClick={() =>
              emitIncoming({
                sourceId: "release-bot",
                tone: "warning",
                title: "Staging queue delayed",
                description: "Worker pool reached 85% capacity.",
                action: {
                  label: "Inspect",
                  onClick: () => setInboxAction("Opened staging queue inspector."),
                },
              })
            }
          >
            Simulate deploy warning
          </Button>
          <Button
            onClick={() =>
              emitIncoming({
                sourceId: "ci-runner",
                tone: "success",
                title: "Nightly build passed",
                description: "All 32 browser suites verified.",
              })
            }
          >
            Simulate build success
          </Button>
        </div>
        <InlineFeedback reserve={["Opened thread: Design review.", "Opened staging queue inspector."]}>
          {inboxAction}
        </InlineFeedback>
        <div className="ut-callout" data-tone="accent">
          <strong>Example inbox entry</strong>
          <span>Mika mentioned you in Design review.</span>
        </div>
      </section>
    </div>
  );
}
