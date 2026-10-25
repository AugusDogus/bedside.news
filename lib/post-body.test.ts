import { describe, expect, test } from "bun:test";
import { PostBody } from "./post-body";

describe("PostBody.parse", () => {
  test("leaves plain text as one segment", () => {
    expect(PostBody.parse("His fever is down.\n\nHe's resting.")).toEqual([
      { kind: "text", text: "His fever is down.\n\nHe's resting." },
    ]);
  });

  test("turns a Markdown link into a link segment between text", () => {
    expect(
      PostBody.parse(
        'If he keeps "[storming](https://www.brainline.org/dchub/storming)," they wait.',
      ),
    ).toEqual([
      { kind: "text", text: 'If he keeps "' },
      {
        kind: "link",
        text: "storming",
        href: "https://www.brainline.org/dchub/storming",
      },
      { kind: "text", text: '," they wait.' },
    ]);
  });

  test("handles several links and a link at the very start or end", () => {
    expect(
      PostBody.parse("[a](https://a.example/) and [b](https://b.example/x)"),
    ).toEqual([
      { kind: "link", text: "a", href: "https://a.example/" },
      { kind: "text", text: " and " },
      { kind: "link", text: "b", href: "https://b.example/x" },
    ]);
  });

  test("keeps non-http links as written so they can't run script", () => {
    expect(PostBody.parse("[click](javascript:alert(1)) ok")).toEqual([
      { kind: "text", text: "[click](javascript:alert(1)) ok" },
    ]);
  });

  test("keeps brackets that aren't a link as written", () => {
    expect(PostBody.parse("Propofol [at 25] (down from 40)")).toEqual([
      { kind: "text", text: "Propofol [at 25] (down from 40)" },
    ]);
  });
});
