"use server";

import { revalidatePath } from "next/cache";
import { API_KEY_LABEL_MAX, ApiKeys } from "@/lib/api-keys";
import { Pages, type Page } from "@/lib/pages";
import { Viewer } from "@/lib/viewer";

export type CreateKeyState =
  | { status: "idle" }
  | { status: "error"; message: string; label: string }
  | { status: "created"; label: string; key: string };

async function managedPage(slug: string): Promise<Page | null> {
  const page = await Pages.find(slug);
  return page !== null && Viewer.canManage(await Viewer.of(page)) ? page : null;
}

const NOT_ALLOWED =
  "Only the page's owners and admins can manage API keys, so nothing changed.";

export async function createApiKey(
  slug: string,
  _prev: CreateKeyState,
  formData: FormData,
): Promise<CreateKeyState> {
  const label = String(formData.get("label") ?? "").trim();
  const page = await managedPage(slug);
  if (page === null) return { status: "error", message: NOT_ALLOWED, label };
  if (label === "" || label.length > API_KEY_LABEL_MAX) {
    return {
      status: "error",
      message: `Name the key so you can tell what uses it, in under ${API_KEY_LABEL_MAX} characters.`,
      label,
    };
  }
  try {
    const { key } = await ApiKeys.create(page.id, label);
    revalidatePath(`/${page.slug}/settings`);
    return { status: "created", label, key };
  } catch (error) {
    console.error(`createApiKey: page ${page.id} failed`, error);
    return {
      status: "error",
      message: "The key couldn't be created. Try again in a moment.",
      label,
    };
  }
}

export async function revokeApiKey(
  slug: string,
  id: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const page = await managedPage(slug);
  if (page === null) return { ok: false, message: NOT_ALLOWED };
  try {
    await ApiKeys.revoke(page.id, id);
  } catch (error) {
    console.error(`revokeApiKey(${id}) failed`, error);
    return {
      ok: false,
      message:
        "The key couldn't be revoked, so it still works. Try again in a moment.",
    };
  }
  revalidatePath(`/${page.slug}/settings`);
  return { ok: true };
}
