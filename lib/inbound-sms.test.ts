import { describe, expect, test } from "bun:test";
import { InboundSms } from "./inbound-sms";

function received(payload: Record<string, unknown>) {
  return { data: { event_type: "message.received", payload } };
}

describe("InboundSms.parse", () => {
  test("STOP auto-response means opted out", () => {
    const event = InboundSms.parse(
      received({
        autoresponse_type: "STOP",
        text: "Stop",
        from: { phone_number: "+18505550123" },
      }),
    );
    expect(event.kind).toBe("opted_out");
    expect(event.kind !== "ignored" && String(event.phone)).toBe(
      "+18505550123",
    );
  });

  test("START auto-response means opted back in", () => {
    expect(
      InboundSms.parse(
        received({
          autoresponse_type: "START",
          from: { phone_number: "+18505550123" },
        }),
      ).kind,
    ).toBe("opted_in");
  });

  test("ordinary replies and HELP are ignored", () => {
    expect(
      InboundSms.parse(
        received({
          text: "thank you!",
          from: { phone_number: "+18505550123" },
        }),
      ).kind,
    ).toBe("ignored");
    expect(
      InboundSms.parse(
        received({
          autoresponse_type: "HELP",
          from: { phone_number: "+18505550123" },
        }),
      ).kind,
    ).toBe("ignored");
  });

  test("other events and malformed bodies are ignored", () => {
    expect(
      InboundSms.parse({
        data: { event_type: "message.finalized", payload: {} },
      }).kind,
    ).toBe("ignored");
    expect(InboundSms.parse(null).kind).toBe("ignored");
    expect(
      InboundSms.parse(
        received({
          autoresponse_type: "STOP",
          from: { phone_number: "+442079460958" },
        }),
      ).kind,
    ).toBe("ignored");
  });
});
