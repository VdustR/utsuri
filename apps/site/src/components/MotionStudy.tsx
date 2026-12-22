import React, { useEffect, useState } from "react";
import { Button, Card, Checkbox, Dialog } from "utsuri";

const labels = {
  ready: "Ready to summarize.",
  voice: "Reading the voice note…",
  thinking: "Thinking…",
  generating: "Writing the summary…",
  done: "Summary ready. Move the review to Friday.",
  error: "Summary failed. Review the note to retry.",
  stopped: "Stopped. Your note is unchanged.",
};

type Stage = keyof typeof labels;

export function MotionStudy() {
  const [signal, setSignal] = useState(false);
  const [fail, setFail] = useState(false);
  const [step, setStep] = useState<{ stage: Stage }>({ stage: "ready" });
  const { stage } = step;
  const busy = stage === "voice" || stage === "thinking" || stage === "generating";

  useEffect(() => {
    if (!busy) return;
    const next: Stage =
      stage === "voice" ? "thinking" : stage === "thinking" ? "generating" : fail ? "error" : "done";
    const timer = window.setTimeout(
      () => setStep((current) => (current === step ? { stage: next } : current)),
      1100,
    );
    return () => window.clearTimeout(timer);
  }, [busy, stage, fail, step]);

  return (
    <Card id="motion-study" className="site-motion-study">
      <h2>From voice note to summary</h2>
      <p>
        Review a sample note, then start or stop a summary. This simulation uses no microphone or AI service.
      </p>
      <div className="site-note-status">
        <span aria-hidden="true" className="site-note-signal" data-active={signal && stage === "voice"}>
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
        <span role="status">{labels[stage]}</span>
      </div>
      <Checkbox label="Show a brief voice animation" checked={signal} onCheckedChange={setSignal} />
      <Checkbox label="Simulate a failed request" disabled={busy} checked={fail} onCheckedChange={setFail} />
      <div className="site-note-actions">
        <Dialog
          trigger="Review note"
          motion="flip"
          title="Voice note"
          description="Could we move the review to Friday? Thursday no longer works."
          confirmLabel={busy ? "Restart summary" : "Summarize"}
          onConfirm={() => setStep({ stage: "voice" })}
        />
        <Button aria-disabled={!busy} onClick={() => setStep({ stage: "stopped" })}>
          Stop
        </Button>
      </div>
    </Card>
  );
}
