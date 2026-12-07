export type ResourceSnapshot = {
  data: unknown;
  error: string | null;
  loading: boolean;
  revision: number;
};
type Entry = {
  snapshot: ResourceSnapshot;
  updatedAt: number;
  listeners: Set<() => void>;
  controller?: AbortController;
  pending?: Promise<void>;
};

/** Session-scoped cache. Shared headers and screens reuse one request. */
export class ResourceStore {
  private entries = new Map<string, Entry>();
  private disposed = false;
  constructor(
    private load: (path: string, signal: AbortSignal) => Promise<unknown>,
    private now: () => number = Date.now,
    private staleTime = 15_000,
  ) {}
  private entry(path: string): Entry {
    let entry = this.entries.get(path);
    if (!entry) {
      entry = {
        snapshot: { data: null, error: null, loading: true, revision: 0 },
        updatedAt: -Infinity,
        listeners: new Set(),
      };
      this.entries.set(path, entry);
    }
    return entry;
  }
  read = (path: string) => this.entry(path).snapshot;
  subscribe = (path: string, listener: () => void) => {
    const entry = this.entry(path);
    entry.listeners.add(listener);
    return () => {
      entry.listeners.delete(listener);
    };
  };
  private publish(entry: Entry, snapshot: ResourceSnapshot) {
    entry.snapshot = snapshot;
    entry.listeners.forEach((listener) => listener());
  }
  fetch(path: string, force = false): Promise<void> {
    if (this.disposed) return Promise.resolve();
    const entry = this.entry(path);
    if (entry.pending) return entry.pending;
    if (
      !force &&
      entry.snapshot.data !== null &&
      this.now() - entry.updatedAt < this.staleTime
    )
      return Promise.resolve();
    const controller = new AbortController();
    entry.controller = controller;
    this.publish(entry, { ...entry.snapshot, loading: true, error: null });
    const revision = entry.snapshot.revision;
    entry.pending = Promise.resolve()
      .then(() => this.load(path, controller.signal))
      .then(
        (data) => {
          if (controller.signal.aborted || this.disposed) return;
          // A write during this request means its response must be revalidated.
          entry.updatedAt =
            revision === entry.snapshot.revision ? this.now() : -Infinity;
          this.publish(entry, {
            data,
            error: null,
            loading: false,
            revision: entry.snapshot.revision,
          });
        },
        (error) => {
          if (controller.signal.aborted || this.disposed) return;
          this.publish(entry, {
            ...entry.snapshot,
            loading: false,
            error:
              error instanceof Error ? error.message : "Không thể tải dữ liệu",
          });
        },
      )
      .finally(() => {
        entry.pending = undefined;
        entry.controller = undefined;
        if (
          !this.disposed &&
          revision !== entry.snapshot.revision &&
          entry.listeners.size
        )
          void this.fetch(path, true);
        this.trim();
      });
    return entry.pending;
  }
  invalidate() {
    for (const entry of this.entries.values()) {
      entry.updatedAt = -Infinity;
      this.publish(entry, {
        ...entry.snapshot,
        revision: entry.snapshot.revision + 1,
      });
    }
  }
  private trim() {
    if (this.entries.size <= 50) return;
    for (const [path, entry] of this.entries) {
      if (!entry.listeners.size && !entry.pending) this.entries.delete(path);
      if (this.entries.size <= 50) break;
    }
  }
  dispose() {
    this.disposed = true;
    for (const entry of this.entries.values()) entry.controller?.abort();
    this.entries.clear();
  }
}
