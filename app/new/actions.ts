"use server";

import { redirect } from "next/navigation";
import { Account } from "@/lib/account";
import { PageInput, type PageInputField } from "@/lib/page-input";
import { Pages } from "@/lib/pages";

export type CreatePageState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      field: PageInputField | null;
      values: Record<"name" | "viewerPassword" | "timeZone" | "color", string>;
    };

export async function createPage(
  _prev: CreatePageState,
  formData: FormData,
): Promise<CreatePageState> {
  const account = await Account.require("/new");
  const values = {
    name: String(formData.get("name") ?? ""),
    viewerPassword: String(formData.get("viewerPassword") ?? ""),
    timeZone: String(formData.get("timeZone") ?? ""),
    color: String(formData.get("color") ?? ""),
  };

  const parsed = PageInput.fromForm(formData);
  if (!parsed.ok) {
    return { status: "error", ...parsed.error, values };
  }

  const created = await Pages.create(account.id, parsed.value);
  if (!created.ok) {
    console.error(`createPage: ${created.detail}`);
    return {
      status: "error",
      message:
        "The page couldn't be created, so nothing was saved. Your answers are still here. Try again in a moment.",
      field: null,
      values,
    };
  }
  redirect("/pages");
}
