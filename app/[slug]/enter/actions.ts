"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Access } from "@/lib/access";
import { trackServerEvent } from "@/lib/analytics";
import { GuessLimit } from "@/lib/guess-limit";
import { Pages } from "@/lib/pages";

export type EnterState =
  | { status: "idle" }
  | { status: "wrong-password" }
  | { status: "page-gone" }
  | { status: "too-many-guesses"; retryAfterMinutes: number };

export async function enter(
  slug: string,
  _prev: EnterState,
  formData: FormData,
): Promise<EnterState> {
  const page = await Pages.find(slug);
  if (page === null) return { status: "page-gone" };

  const allowed = await GuessLimit.check(page.id);
  if (!allowed.ok) {
    return {
      status: "too-many-guesses",
      retryAfterMinutes: allowed.retryAfterMinutes,
    };
  }

  const password = formData.get("password");
  if (typeof password !== "string" || !Access.passwordMatches(page, password)) {
    await GuessLimit.recordFailure(page.id);
    await trackServerEvent("Sign in", { result: "wrong_password" });
    return { status: "wrong-password" };
  }
  await GuessLimit.clear(page.id);

  await trackServerEvent("Sign in", { result: "reader" });
  (await cookies()).set(
    Access.cookieName(page.id),
    Access.tokenFor(page),
    Access.cookieOptions,
  );
  redirect(`/${page.slug}`);
}
