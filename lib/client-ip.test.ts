import { describe, expect, test } from "bun:test";
import { ClientIp } from "./client-ip";

describe("ClientIp.fromForwardedFor", () => {
  test("takes the first address in the header", () => {
    expect(ClientIp.fromForwardedFor("203.0.113.7, 10.0.0.1")).toBe(
      "203.0.113.7",
    );
    expect(ClientIp.fromForwardedFor(null)).toBe("unknown");
    expect(ClientIp.fromForwardedFor(" ")).toBe("unknown");
  });

  test("groups IPv6 addresses by their /64 network", () => {
    const a = ClientIp.fromForwardedFor("2001:db8:85a3:12:8a2e:370:7334:1");
    const b = ClientIp.fromForwardedFor("2001:DB8:85A3:12::ffff");
    expect(a).toBe("2001:db8:85a3:12::/64");
    expect(b).toBe(a);
    expect(ClientIp.fromForwardedFor("2001:db8::1")).toBe("2001:db8:0:0::/64");
    expect(ClientIp.fromForwardedFor("fe80::1%eth0")).toBe("fe80:0:0:0::/64");
    expect(ClientIp.fromForwardedFor("::1")).toBe("0:0:0:0::/64");
  });

  test("treats IPv4-mapped IPv6 as IPv4", () => {
    expect(ClientIp.fromForwardedFor("::ffff:203.0.113.7")).toBe("203.0.113.7");
  });

  test("keeps anything unrecognized as one bucket", () => {
    expect(ClientIp.fromForwardedFor("not an ip")).toBe("not an ip");
    expect(ClientIp.fromForwardedFor("1:2:3")).toBe("1:2:3");
  });
});
