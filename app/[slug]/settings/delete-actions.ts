"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { updateTag } from "next/cache";
import { auth } from "@/lib/auth";
import { Pages } from "@/lib/pages";
import { Viewer } from "@/lib/viewer";

export type DeleteState =
  { status: "idle" } | { status: "error"; message: string };

// Only owners can delete a page. They confirm by typing its address.
export async function deletePage(
  slug: string,
  _prev: DeleteState,
  formData: FormData,
): Promise<DeleteState> {
  const page = await Pages.find(slug);
  if (page === null) redirect("/pages");
  const viewer = await Viewer.of(page);
  if (viewer.kind !== "member" || viewer.role !== "owner") {
    return {
      status: "error",
      message: "Only the page's owners can delete it, so nothing was deleted.",
    };
  }
  if (String(formData.get("confirm") ?? "").trim() !== page.slug) {
    return {
      status: "error",
      message: `Type ${page.slug} to confirm. Nothing was deleted.`,
    };
  }

  try {
    await Pages.removeContent(page.id);
    await auth.api.deleteOrganization({
      body: { organizationId: page.id },
      headers: await headers(),
    });
  } catch (error) {
    console.error(`deletePage: deleting page ${page.id} failed`, error);
    return {
      status: "error",
      message:
        "The page couldn't be fully deleted. Some of it may already be gone. Try again to finish deleting it.",
    };
  }
  updateTag(Pages.tagFor(page.slug));
  redirect("/pages");
}
