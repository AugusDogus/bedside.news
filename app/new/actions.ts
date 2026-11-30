"use server";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { Account } from "@/lib/account";
import { trackServerEvent } from "@/lib/analytics";
import { PageDraft, type PageDraftError } from "@/lib/page-draft";
import { PAGES_PER_ACCOUNT, Pages } from "@/lib/pages";
import { Posts } from "@/lib/posts";
import { SiteUrl } from "@/lib/site-url";

// The address a page about `name` would get right now, e.g. "bedside.news/john".
// Nothing is reserved: publishing picks the next free one if it's taken by then.
export async function previewAddress(name: string): Promise<string | null> {
  const trimmed = name.trim().slice(0, 200);
  if (trimmed === "") return null;
  return SiteUrl.display(`/${await Pages.freeSlug(trimmed)}`);
}

export type PublishState =
  | { status: "idle" }
  | { status: "needs_account" }
  | { status: "invalid"; error: PageDraftError }
  | { status: "failed"; message: string };

// Turns the draft from /new into a page owned by the signed-in account, with
// its first update if there is one, then shows the owner how to share it.
// The first update notifies nobody: no one has subscribed yet.
export async function publishPage(rawDraft: unknown): Promise<PublishState> {
  const account = await Account.current();
  if (!account) return { status: "needs_account" };

  const draft = PageDraft.toPublish(PageDraft.parse(rawDraft));
  if (!draft.ok) return { status: "invalid", error: draft.error };

  const created = await Pages.create(account.id, draft.value.settings);
  if (!created.ok && created.reason === "limit_reached") {
    return {
      status: "failed",
      message: `You already run ${PAGES_PER_ACCOUNT} pages, the most one account can have, so this one wasn't published. Your draft is still here. Delete a page you no longer need from its settings, then try again.`,
    };
  }
  if (!created.ok) {
    console.error(`publishPage: ${created.detail}`);
    return {
      status: "failed",
      message:
        "The page couldn't be created, so nothing was published. Your draft is still here. Try again in a moment.",
    };
  }
  const { page } = created;
  // A visit to this address before it existed may have cached "not found".
  updateTag(Pages.tagFor(page.slug));

  const update = draft.value.firstUpdate;
  let updateSaved = true;
  if (update) {
    try {
      await Posts.create(page.id, update);
      updateTag(Posts.tagFor(page.id));
    } catch (error) {
      // The page exists either way. The welcome screen says the update
      // didn't save, so the owner can post it from the page.
      updateSaved = false;
      console.error(
        `publishPage: page ${page.id} was created but its first update wasn't saved`,
        error,
      );
    }
  }
  await trackServerEvent("Page published", { firstUpdate: update !== null });
  redirect(`/${page.slug}/welcome${updateSaved ? "" : "?update=unsaved"}`);
}
