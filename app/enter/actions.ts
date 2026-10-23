"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Access } from "@/lib/access";

export type EnterState = { status: "idle" } | { status: "wrong-password" };

export async function enter(
  _prev: EnterState,
  formData: FormData,
): Promise<EnterState> {
  const password = formData.get("password");
  const role =
    typeof password === "string" ? Access.roleForPassword(password) : null;
  const token = role === null ? null : Access.tokenFor(role);
  if (token === null) {
    return { status: "wrong-password" };
  }

  (await cookies()).set(Access.cookieName, token, Access.cookieOptions);
  redirect("/");
}
