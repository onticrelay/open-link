export type TimeoutHandle = ReturnType<typeof setTimeout>;
type Scheduler = (callback: () => void, delay: number) => TimeoutHandle;
type Canceller = (handle: TimeoutHandle) => void;

export function createSessionTasks(
  scheduler: Scheduler = setTimeout,
  canceller: Canceller = clearTimeout,
) {
  const handles = new Set<TimeoutHandle>();
  return {
    schedule(callback: () => void, delay: number): TimeoutHandle {
      const handle = scheduler(() => { handles.delete(handle); callback(); }, delay);
      handles.add(handle);
      return handle;
    },
    clear(): void { handles.forEach((handle) => canceller(handle)); handles.clear(); },
    get size(): number { return handles.size; },
  };
}
