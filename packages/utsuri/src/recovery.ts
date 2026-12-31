import { useCallback, useEffect, useMemo, useState } from "react";
import { validateScope } from "./continuity.js";

type Id = string | number;

function snapshot<K extends Id>(ids: readonly K[]) {
  const keys = new Set<K>();
  for (const id of ids) {
    validateScope(id);
    if (keys.has(id)) throw new Error("Recovery requires unique IDs.");
    keys.add(id);
  }
  return Array.from(keys);
}

type Edit<K extends Id> =
  | { type: "remove"; ids: readonly K[] }
  | { type: "restore"; id: K }
  | { type: "undo" };

export function editHistory<K extends Id>(history: K[][], edit: Edit<K>): K[][] {
  if (edit.type === "undo") return history.slice(0, -1);
  if (edit.type === "restore")
    return history.map((group) => group.filter((id) => id !== edit.id)).filter((group) => group.length);
  const removed = new Set(history.flat());
  const fresh = snapshot(edit.ids).filter((id) => !removed.has(id));
  return fresh.length ? [...history, fresh] : history;
}

export function useRemovalHistory<K extends Id = string>() {
  const [history, set] = useState<K[][]>([]);
  const removed: ReadonlySet<K> = useMemo(() => new Set(history.flat()), [history]);
  const remove = useCallback((ids: readonly K[]) => {
    const keys = snapshot(ids);
    set((previous) => editHistory(previous, { type: "remove", ids: keys }));
  }, []);
  const restore = useCallback((id: K) => {
    validateScope(id);
    set((previous) => editHistory(previous, { type: "restore", id }));
  }, []);
  const undo = useCallback(() => set((previous) => editHistory(previous, { type: "undo" })), []);
  const reset = useCallback(() => set([]), []);
  const last: readonly K[] = history.at(-1) ?? [];
  return { removed, last, remove, restore, undo, reset };
}

export type RecoveryJob<K extends Id> =
  | { id: K; phase: "queued" | "running" | "succeeded" | "canceled" }
  | { id: K; phase: "failed"; reason: unknown };

type Work<K extends Id> = (id: K, signal: AbortSignal) => Promise<void>;

export class RecoveryBatch<K extends Id> {
  private current: readonly RecoveryJob<K>[] = [];
  private active: AbortController | null = null;
  private work: Work<K> | null = null;

  constructor(private publish: (jobs: readonly RecoveryJob<K>[]) => void) {}

  private commit(jobs: RecoveryJob<K>[]) {
    this.current = jobs;
    this.publish(jobs);
  }

  dispose = () => {
    const controller = this.active;
    this.active = null;
    this.work = null;
    this.current = [];
    controller?.abort();
  };

  reset = () => {
    this.dispose();
    this.commit([]);
  };

  cancel = () => {
    const controller = this.active;
    if (!controller) return;
    this.active = null;
    this.commit(
      this.current.map((job) =>
        job.phase === "running" || job.phase === "queued" ? { id: job.id, phase: "canceled" } : job,
      ),
    );
    controller.abort();
  };

  private async execute(ids: readonly K[], work: Work<K>) {
    const controller = new AbortController();
    this.active = controller;
    const { signal } = controller;
    const update = (next: RecoveryJob<K>) =>
      this.commit(this.current.map((job) => (job.id === next.id ? next : job)));
    for (const id of ids) {
      update({ id, phase: "running" });
      try {
        await work(id, signal);
      } catch (reason) {
        if (signal.aborted) return;
        update({ id, phase: "failed", reason });
        continue;
      }
      if (signal.aborted) return;
      update({ id, phase: "succeeded" });
    }
    this.active = null;
  }

  run = (ids: readonly K[], work: Work<K>) => {
    if (this.active) return;
    const keys = snapshot(ids);
    this.work = work;
    this.commit(keys.map((id) => ({ id, phase: "queued" })));
    return this.execute(keys, work);
  };

  retry(view: readonly RecoveryJob<K>[]) {
    if (view !== this.current || this.active || !this.work) return;
    const failed = view.filter((job) => job.phase === "failed").map((job) => job.id);
    if (!failed.length) return;
    this.commit(view.map((job) => (job.phase === "failed" ? { id: job.id, phase: "queued" } : job)));
    return this.execute(failed, this.work);
  }
}

export function useRetryableBatch<K extends Id = string>() {
  const [jobs, setJobs] = useState<readonly RecoveryJob<K>[]>([]);
  const [batch] = useState(() => new RecoveryBatch<K>(setJobs));
  useEffect(() => batch.dispose, [batch]);
  const failed = jobs.filter((job) => job.phase === "failed").map((job) => job.id);
  const pending = jobs.some((job) => job.phase === "queued" || job.phase === "running");
  const retry = useCallback(() => batch.retry(jobs), [batch, jobs]);
  return {
    jobs,
    failed,
    pending,
    run: batch.run,
    retry,
    cancel: batch.cancel,
    reset: batch.reset,
  };
}
