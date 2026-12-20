import { useRef, useState } from "react";
import {
  AlertDialog,
  Button,
  Card,
  Checkbox,
  InlineFeedback,
  Swap,
  useRemovalHistory,
  useRetryableBatch,
} from "utsuri";

const policies = [
  ["A", "Confirm first", "Ask before every removal, even when a copy exists."],
  ["B", "Undo first", "Stage both removals. Keep the originals until you apply changes."],
  ["C", "By consequence", "Undo a proof removal. Confirm before deleting the only original."],
] as const;
const records = ["Cover proof", "Source archive"] as const;
type RecordName = (typeof records)[number];
type Decision = RecordName | "Apply changes";

function Comparison({ policy: [letter, title, description] }: { policy: (typeof policies)[number] }) {
  const staged = useRemovalHistory<RecordName>();
  const [deleted, setDeleted] = useState<RecordName[]>([]);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [message, report] = useState("");
  const destination = useRef<HTMLElement | null>(null);
  const reset = useRef<HTMLButtonElement>(null);
  const confirm = () => {
    if (!decision) return;
    const targets = decision === "Apply changes" ? Array.from(staged.removed) : [decision];
    setDeleted((previous) => [...previous, ...targets]);
    if (decision === "Apply changes") staged.reset();
    destination.current = reset.current;
    report(`${targets.join(" and ")} deleted.`);
  };
  return (
    <Card>
      <section aria-label={title} className="recovery-policy">
        <h2 className="ut-display">
          {letter} · {title}
        </h2>
        <p>{description}</p>
        {records.map((name) => {
          const gone = deleted.includes(name);
          const removed = staged.removed.has(name);
          const labels = { deleted: "Deleted", undo: "Undo", remove: "Remove" };
          const action = gone ? "deleted" : removed ? "undo" : "remove";
          return (
            <div className="recovery-line" key={name}>
              <span>{name}</span>
              <Button
                disabled={gone}
                aria-label={`${labels[action]} ${name}`}
                onClick={(event) => {
                  if (removed) {
                    staged.restore(name);
                    report(`${name} restored.`);
                  } else if (letter === "A" || (letter === "C" && name === "Source archive")) {
                    destination.current = event.currentTarget;
                    setDecision(name);
                  } else {
                    staged.remove([name]);
                    report(`${name} removed. Undo is available.`);
                  }
                }}
              >
                <Swap stateKey={action} labels={labels} />
              </Button>
            </div>
          );
        })}
        <InlineFeedback
          reserve={["Cover proof and Source archive deleted.", "Source archive removed. Undo is available."]}
        >
          {message}
        </InlineFeedback>
        <div className="site-row">
          {letter === "B" && (
            <Button
              disabled={!staged.removed.size}
              onClick={(event) => {
                destination.current = event.currentTarget;
                setDecision("Apply changes");
              }}
            >
              Apply changes
            </Button>
          )}
          <button
            className="ut-btn"
            data-variant="ghost"
            type="button"
            ref={reset}
            onClick={() => {
              staged.reset();
              setDeleted([]);
              report("Examples reset.");
            }}
          >
            Reset
          </button>
        </div>
        <AlertDialog
          open={decision !== null}
          onOpenChange={(open) => {
            if (!open) setDecision(null);
          }}
          finalFocus={destination}
          confirmLabel="Delete"
          confirmVariant="danger"
          onConfirm={confirm}
          title={decision === "Apply changes" ? "Apply staged removals?" : `Delete ${decision ?? "record"}?`}
          description={`${decision === "Apply changes" ? Array.from(staged.removed).join(" and ") : (decision ?? "This record")} will be deleted. Only resetting this example can bring it back.`}
        />
      </section>
    </Card>
  );
}

const sheets = ["Cover", "Index", "Colophon"] as const;
type Sheet = (typeof sheets)[number];
const labels = {
  queued: "Queued",
  running: "Sending…",
  failed: "Failed",
  succeeded: "Sent",
  canceled: "Canceled",
};

function Delivery() {
  const batch = useRetryableBatch<Sheet>();
  const [attempts, setAttempts] = useState<Partial<Record<Sheet, number>>>({});
  const [note, setNote] = useState("Check margins before print");
  const [slow, setSlow] = useState(false);
  const [failure, setFailure] = useState(true);
  const run = () => {
    const first = new Set<Sheet>();
    setAttempts({});
    void batch.run(sheets, async (id) => {
      setAttempts((previous) => ({ ...previous, [id]: (previous[id] ?? 0) + 1 }));
      await new Promise((resolve) => setTimeout(resolve, slow ? 1600 : 380));
      if (failure && id === "Index" && !first.has(id)) {
        first.add(id);
        throw new Error("Index unavailable");
      }
    });
  };
  const canceled = batch.jobs.some((job) => job.phase === "canceled");
  const status = batch.pending
    ? "Sending proofs…"
    : batch.failed.length
      ? "Index failed. Retry just that proof."
      : canceled
        ? "Stopped. Check delivery before restarting."
        : batch.jobs.length
          ? "All proofs sent."
          : "";
  return (
    <Card>
      <div className="recovery-batch">
        <section aria-label="Delivery controls">
          <h2 className="ut-display">Send a proof set</h2>
          <p>Simulate a partial failure. A retry should leave the other two proofs untouched.</p>
          <label className="ut-field">
            Delivery note
            <input className="ut-input" value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          <div className="site-row">
            <Checkbox
              disabled={batch.pending}
              checked={failure}
              onCheckedChange={setFailure}
              label="Fail Index once"
            />
            <Checkbox
              disabled={batch.pending}
              checked={slow}
              onCheckedChange={setSlow}
              label="Slow delivery"
            />
          </div>
          <div className="site-row">
            <Button variant="primary" pending={batch.pending} onClick={run}>
              Send set
            </Button>
            <Button
              disabled={!batch.failed.length || batch.pending}
              focusableWhenDisabled
              onClick={() => void batch.retry()}
            >
              Retry failed
            </Button>
            <Button disabled={!batch.pending} focusableWhenDisabled onClick={batch.cancel}>
              Cancel
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                batch.reset();
                setAttempts({});
              }}
            >
              Reset jobs
            </Button>
          </div>
        </section>
        <section aria-label="Delivery results">
          <h2 className="ut-display">Delivery log</h2>
          {sheets.map((id) => {
            const job = batch.jobs.find((item) => item.id === id);
            return (
              <div key={id} className="recovery-line">
                <strong>{id}</strong>
                <span>{job ? labels[job.phase] : "Ready"}</span>
                <span className="ut-mono">× {attempts[id] ?? 0}</span>
              </div>
            );
          })}
          <InlineFeedback
            error={!!batch.failed.length}
            reserve={["Stopped. Check delivery before restarting."]}
          >
            {status}
          </InlineFeedback>
        </section>
      </div>
    </Card>
  );
}

export function RecoveryFixture() {
  return (
    <div className="recovery-fixture">
      <header>
        <h1 className="ut-display">Error recovery</h1>
        <p>
          Remove a replaceable proof and a unique archive in each column. Compare when you can change your
          mind.
        </p>
      </header>
      <div className="recovery-grid">
        {policies.map((policy) => (
          <Comparison key={policy[0]} policy={policy} />
        ))}
      </div>
      <Delivery />
      <p>
        All changes stay in this example. Reload to start over.{" "}
        <a href="/foundations#recovery">Recovery guidelines</a>
      </p>
    </div>
  );
}
