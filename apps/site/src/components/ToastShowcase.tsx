import { useState } from "react";
import { Button, Checkbox, CopyButton, Swap, useActionFeedback } from "utsuri";

export function ToastShowcase() {
  const action = useActionFeedback(["Offline. Reconnect and retry.", "Demo saved.", "Saving…"]);
  const [offline, setOffline] = useState(false);
  return (
    <div style={{ display: "grid", gap: 24 }}>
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
      <section>
        <h3 className="ut-display site-example-title">Incoming events</h3>
        <p>
          Show a brief notification for an unsolicited update outside the current view. Keep it in the inbox.
          A server response to your save still belongs beside Save.
        </p>
        <div className="ut-callout" data-tone="accent">
          <strong>Example inbox entry</strong>
          <span>Mika mentioned you in Design review.</span>
        </div>
      </section>
    </div>
  );
}
