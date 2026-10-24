import { describe, expect, test } from "bun:test";
import { Phone } from "./phone";

describe("Phone.parse", () => {
  test.each([
    "(850) 555-0123",
    "850-555-0123",
    "850.555.0123",
    "8505550123",
    "+1 850 555 0123",
    "1 (850) 555-0123",
  ])("normalizes %p to E.164", (input) => {
    expect(Phone.parse(input)).toBe(Phone.parse("+18505550123"));
    expect(String(Phone.parse(input))).toBe("+18505550123");
  });

  test.each([
    "",
    "555-0123",
    "850555012",
    "085 555 0123",
    "850 155 0123",
    "+44 20 7946 0958",
    "28505550123",
  ])("rejects %p", (input) => {
    expect(Phone.parse(input)).toBeNull();
  });
});

describe("Phone.format", () => {
  test("formats for display", () => {
    const phone = Phone.parse("+18505550123");
    expect(phone).not.toBeNull();
    if (phone) expect(Phone.format(phone)).toBe("(850) 555-0123");
  });
});
