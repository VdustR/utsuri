import { useRef, useState } from "react";
import { Button, Toggle, UploadQueue, type UploadQueueHandle } from "utsuri";

export function ComponentLiveDemo() {
  const queue = useRef<UploadQueueHandle>(null);
  const [failed] = useState(() => new WeakSet<File>());
  const [simulate, setSimulate] = useState(false);
  return (
    <div className="ut-field">
      <div className="site-row">
        <Button
          onClick={() =>
            queue.current?.enqueue(
              ["Palette.json", "Spacing.css", "Typography.css"].map(
                (name) => new File(["Example"], name, { type: "text/plain" }),
              ),
            )
          }
        >
          Try sample files
        </Button>
        <Toggle pressed={simulate} onPressedChange={setSimulate}>
          Simulate first attempt failure
        </Toggle>
      </div>
      <UploadQueue
        ref={queue}
        label="Drop JSON, CSS, or text files here · Local simulation"
        accept=".json,.css,.txt,text/plain"
        concurrency={2}
        upload={(file, { signal, onProgress }) =>
          new Promise<void>((resolve, reject) => {
            let percent = 0;
            const timer = window.setInterval(() => {
              percent += 10;
              onProgress(percent);
              if (simulate && percent === 40 && !failed.has(file)) {
                failed.add(file);
                window.clearInterval(timer);
                reject(new Error("Simulated failure"));
              } else if (percent === 100) {
                window.clearInterval(timer);
                resolve();
              }
            }, 180);
            signal.addEventListener(
              "abort",
              () => {
                window.clearInterval(timer);
                reject(signal.reason);
              },
              { once: true },
            );
          })
        }
      />
    </div>
  );
}
