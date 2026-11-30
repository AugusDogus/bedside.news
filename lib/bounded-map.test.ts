import { describe, expect, test } from "bun:test";
import { BoundedMap } from "./bounded-map";

describe("BoundedMap.run", () => {
  test("keeps results in order", async () => {
    const out = await BoundedMap.run([3, 1, 2], 2, async (n) => {
      await Bun.sleep(n);
      return n * 10;
    });
    expect(out).toEqual([30, 10, 20]);
  });

  test("never runs more than the limit at once", async () => {
    let running = 0;
    let most = 0;
    await BoundedMap.run(
      Array.from({ length: 25 }, (_, i) => i),
      10,
      async () => {
        running++;
        most = Math.max(most, running);
        await Bun.sleep(1);
        running--;
      },
    );
    expect(most).toBe(10);
  });

  test("handles no items", async () => {
    expect(await BoundedMap.run([], 10, async () => 1)).toEqual([]);
  });
});
