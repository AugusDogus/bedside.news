import { describe, expect, test } from "bun:test";
import { SiteUrl } from "./site-url";

describe("SiteUrl.originFrom", () => {
  test("uses BETTER_AUTH_URL when it is set", () => {
    expect(
      SiteUrl.originFrom({
        BETTER_AUTH_URL: "https://bedside.news/",
        VERCEL_BRANCH_URL: "bedside-news-git-x-team.vercel.app",
      }),
    ).toBe("https://bedside.news");
  });

  test("uses the branch address on a preview deployment", () => {
    expect(
      SiteUrl.originFrom({
        VERCEL_BRANCH_URL: "bedside-news-git-x-team.vercel.app",
        VERCEL_URL: "bedside-news-abc123-team.vercel.app",
      }),
    ).toBe("https://bedside-news-git-x-team.vercel.app");
  });

  test("falls back to the deployment address, then localhost", () => {
    expect(
      SiteUrl.originFrom({ VERCEL_URL: "bedside-news-abc123-team.vercel.app" }),
    ).toBe("https://bedside-news-abc123-team.vercel.app");
    expect(SiteUrl.originFrom({})).toBe("http://localhost:3000");
  });
});

describe("SiteUrl.deploymentOriginsFrom", () => {
  test("lists both Vercel addresses so sign-in works on either", () => {
    expect(
      SiteUrl.deploymentOriginsFrom({
        VERCEL_BRANCH_URL: "bedside-news-git-x-team.vercel.app",
        VERCEL_URL: "bedside-news-abc123-team.vercel.app",
      }),
    ).toEqual([
      "https://bedside-news-git-x-team.vercel.app",
      "https://bedside-news-abc123-team.vercel.app",
    ]);
    expect(SiteUrl.deploymentOriginsFrom({})).toEqual([]);
  });
});
