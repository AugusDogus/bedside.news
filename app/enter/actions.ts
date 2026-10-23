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
  if (typeof password !== "string" || !Access.isPasswordCorrect(password)) {
    return { status: "wrong-password" };
  }

  (await cookies()).set(Access.cookieName, Access.token, Access.cookieOptions);
  redirect("/");
}
