import { useState } from "react";
import {
  Button,
  Card,
  Checkbox,
  SegmentedControl,
  Skeleton,
  Swap,
  UTSURI_PENDING,
  useActionFeedback,
} from "utsuri";

const latency = [
  { value: "80", label: "80 ms" },
  { value: "850", label: "850 ms" },
  { value: "4500", label: "4.5 s" },
] as const;
const policies = [
  ["A", "Replace immediately", "Even a fast response can flash a placeholder."],
  ["B", "Delay the placeholder", "Short waits pass quietly. A longer wait hides the result."],
  ["C", "Keep the last result", "The last report stays readable until the next one arrives."],
] as const;
const messages = {
  pending: "Refreshing the report…",
  slow: "Still refreshing. Cancel to keep the last report.",
  error: "Refresh failed. Your last report is safe. Retry when ready.",
  success: "Report updated.",
};
const canceled = "Refresh canceled. The report is unchanged.";
const samples = [...Object.values(messages), canceled];

function request(ms: number, fail: boolean, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => (fail ? reject(new Error("Simulated outage")) : resolve()), ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(signal.reason);
      },
      { once: true },
    );
  });
}

export function PerformanceFixture() {
  const [duration, setDuration] = useState<"80" | "850" | "4500">("850");
  const [failure, setFailure] = useState(false);
  const [version, setVersion] = useState(1);
  const action = useActionFeedback(samples);
  const retry = action.phase === "error";
  const start = async () => {
    const fail = failure;
    setFailure(false);
    if (await action.run((signal) => request(Number(duration), fail, signal), messages)) {
      setVersion((previous) => previous + 1);
    }
  };
  const delayed = action.wait === "waiting" || action.wait === "slow";
  return (
    <div className="performance-fixture">
      <header>
        <h1 className="ut-display">Perceived performance</h1>
        <p>One request, three ways to wait. Refresh the same traffic report at different speeds.</p>
      </header>
      <div className="performance-controls">
        <SegmentedControl
          aria-label="Simulated latency"
          value={duration}
          options={latency}
          disabled={action.pending}
          onValueChange={setDuration}
        />
        <Checkbox
          label="Fail next request"
          disabled={action.pending}
          checked={failure}
          onCheckedChange={setFailure}
        />
        <div className="performance-actions">
          <Button variant="primary" pending={action.pending} onClick={() => void start()}>
            <Swap stateKey={retry} labels={{ true: "Retry", false: "Refresh" }} />
          </Button>
          <Button
            variant="ghost"
            disabled={!action.pending}
            focusableWhenDisabled
            onClick={() => action.report(canceled)}
          >
            Cancel
          </Button>
        </div>
      </div>
      {action.feedback}
      <div className="performance-reports" aria-busy={action.pending}>
        {policies.map(([id, title, description]) => {
          const hidden = id === "A" ? action.pending : id === "B" && delayed;
          return (
            <Card key={id} data-policy={id}>
              <h2 className="ut-display">
                {id} · {title}
              </h2>
              <Skeleton loading={hidden}>
                <span className="performance-data">
                  <span>Visits · Report {version}</span>
                  <strong className="ut-display">{(12340 + version * 136).toLocaleString("en-US")}</strong>
                  <span className="performance-series" aria-hidden="true">
                    {Array.from({ length: 21 }, (_, i) => (
                      <span key={i} style={{ height: 22 + ((i * 13 + version * 7) % 31) + i * 2 + "%" }} />
                    ))}
                  </span>
                </span>
              </Skeleton>
              <p>{description}</p>
            </Card>
          );
        })}
      </div>
      <footer>
        <a href="/foundations#perceived-performance">Design guidelines</a> · B and C wait{" "}
        {UTSURI_PENDING.revealMs} ms before showing transient feedback. Results appear immediately.
      </footer>
    </div>
  );
}
