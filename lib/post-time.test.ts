import { describe, expect, test } from "bun:test";
import { PostTime } from "./post-time";

const moment = new Date("2026-10-24T19:23:00Z");

describe("PostTime.inZone", () => {
  test("formats in the page's zone, not the machine's", () => {
    expect(PostTime.inZone("America/Chicago").full(moment)).toBe(
      "Oct 24, 2026 · 2:23 PM CDT",
    );
    expect(PostTime.inZone("Europe/London").full(moment)).toBe(
      "Oct 24, 2026 · 8:23 PM GMT+1",
    );
  });

  test("moves the date across midnight", () => {
    expect(PostTime.inZone("Asia/Tokyo").short(moment)).toBe("Oct 25");
    expect(PostTime.inZone("America/Chicago").short(moment)).toBe("Oct 24");
  });
});
