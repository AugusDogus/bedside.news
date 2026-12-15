"use server";

import { updateTag } from "next/cache";
import { PageInput, type PageInputField } from "@/lib/page-input";
import { Pages } from "@/lib/pages";
import { Viewer } from "@/lib/viewer";

export type SettingsValues = Record<PageInputField, string>;

export type SettingsState =
  | { status: "idle" }
  | {
      status: "error";
      message: string;
      field: PageInputField | null;
      values: SettingsValues;
    }
  | { status: "saved"; password: "unchanged" | "changed" | "removed" };

export async function saveSettings(
  slug: string,
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const values: SettingsValues = {
    name: String(formData.get("name") ?? ""),
    title: String(formData.get("title") ?? ""),
    viewerPassword: String(formData.get("viewerPassword") ?? ""),
    timeZone: String(formData.get("timeZone") ?? ""),
    color: String(formData.get("color") ?? ""),
  };
  const page = await Pages.find(slug);
  if (page === null) {
    return {
      status: "error",
      message:
        "This page no longer exists, so nothing was saved. Reload to check the address.",
      field: null,
      values,
    };
  }
  if (!Viewer.canManage(await Viewer.of(page))) {
    return {
      status: "error",
      message:
        "Only the page's owners and admins can change its settings, so nothing was saved.",
      field: null,
      values,
    };
  }

  const parsed = PageInput.fromForm(formData, {
    currentPassword: page.viewerPassword,
  });
  if (!parsed.ok) return { status: "error", ...parsed.error, values };

  try {
    await Pages.updateSettings(page.id, parsed.value);
  } catch (error) {
    console.error(`saveSettings: updating page ${page.id} failed`, error);
    return {
      status: "error",
      message:
        "The settings couldn't be saved, so the page is unchanged. Your changes are still here. Try again in a moment.",
      field: null,
      values,
    };
  }
  updateTag(Pages.tagFor(page.slug));
  const password = parsed.value.viewerPassword;
  return {
    status: "saved",
    password:
      password === page.viewerPassword
        ? "unchanged"
        : password === ""
          ? "removed"
          : "changed",
  };
}
