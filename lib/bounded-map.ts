// Runs an async function over a list with at most `limit` calls in flight,
// e.g. to send push notifications without opening hundreds of connections at
// once. Results keep the list's order. `fn` should not throw; a throw rejects
// the whole run.

async function run<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker(): Promise<void> {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]);
    }
  }
  const workers = Math.max(1, Math.min(limit, items.length));
  await Promise.all(Array.from({ length: workers }, worker));
  return results;
}

export const BoundedMap = { run } as const;
