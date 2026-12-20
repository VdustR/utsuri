import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Calendar, TreeView } from "../src/index.tsx";
import { UploadScheduler, type UploadHandler, type UploadItem } from "../src/upload-queue.tsx";

test("tree keys cannot overwrite a node in another branch", () => {
  const leaf = { id: "notes", label: "Notes" };
  expect(() =>
    renderToStaticMarkup(
      <TreeView label="Documents" items={[leaf, { id: "archive", label: "Archive", children: [leaf] }]} />,
    ),
  ).toThrow("unique nonempty IDs");
});

test("localized Gregorian ranges keep ISO values on the server", () => {
  const html = renderToStaticMarkup(
    <Calendar
      label="Dates"
      name="stay"
      locale="ja-JP"
      mode="range"
      defaultValue={{ start: "2028-02-27", end: "2028-02-29" }}
    />,
  );
  expect(html).toContain('name="stay.start" value="2028-02-27"');
  expect(html).toContain('name="stay.end" value="2028-02-29"');
  expect(html).toContain('data-date="2028-02-29"');
  expect(html).toContain("2028年");
});

test("upload slots, retry isolation, queued cancellation and disposal", async () => {
  let snapshot: UploadItem[] = [];
  const queue = new UploadScheduler((items) => {
    snapshot = items;
  });
  const calls: Array<Parameters<UploadHandler>[1] & { done: () => void; fail: () => void }> = [];
  const upload: UploadHandler = (_, context) =>
    new Promise<void>((resolve, reject) => {
      calls.push({ ...context, done: resolve, fail: () => reject(new Error("Offline")) });
    });
  const statuses = () => snapshot.map((item) => item.status);
  const file = new File(["data"], "report.txt");
  queue.configure(1, false);
  queue.add([file, file, file], upload);
  expect(statuses()).toEqual(["uploading", "queued", "queued"]);
  queue.cancel(1);
  queue.cancel(0);
  expect(calls[0]!.signal.aborted).toBe(true);
  await Bun.sleep(0);
  expect(statuses()).toEqual(["canceled", "canceled", "uploading"]);
  expect(calls).toHaveLength(2);
  queue.configure(1, true);
  queue.start(0, upload);
  calls[1]!.fail();
  await Bun.sleep(0);
  expect(statuses()).toEqual(["queued", "canceled", "failed"]);
  expect(snapshot[2]!.error).toBeInstanceOf(Error);
  queue.configure(1, false);
  calls[2]!.onProgress(49.6);
  calls[0]!.onProgress(88);
  calls[0]!.done();
  await Bun.sleep(0);
  expect(snapshot[0]!.progress).toBe(50);
  expect(snapshot[0]!.status).toBe("uploading");
  queue.start(2, upload);
  calls[2]!.done();
  await Bun.sleep(0);
  expect(statuses()).toEqual(["complete", "canceled", "uploading"]);
  expect(snapshot[0]!.progress).toBe(100);
  queue.remove(0);
  queue.dispose();
  const before = snapshot;
  expect(calls[3]!.signal.aborted).toBe(true);
  calls[3]!.onProgress(90);
  calls[3]!.done();
  await Bun.sleep(0);
  expect(snapshot).toBe(before);
});
