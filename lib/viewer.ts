import "server-only";
import { cookies } from "next/headers";
import { Access } from "@/lib/access";
import { Account } from "@/lib/account";
import { Pages, type Page, type PageRole } from "@/lib/pages";

// Who is looking at a page. Members are signed-in accounts on the page's
// organization; readers entered the page's shared password, or the page has
// none.
export type Viewer =
  | { kind: "none" }
  | { kind: "reader" }
  | { kind: "member"; role: PageRole; accountId: string };

// Reads the request, so callers must sit behind a <Suspense> boundary.
async function of(page: Pick<Page, "id" | "viewerPassword">): Promise<Viewer> {
  const account = await Account.current();
  if (account) {
    const role = await Pages.roleOf(page.id, account.id);
    if (role) return { kind: "member", role, accountId: account.id };
  }
  if (Access.isOpen(page)) return { kind: "reader" };
  const token = (await cookies()).get(Access.cookieName(page.id))?.value;
  return Access.tokenMatches(page, token)
    ? { kind: "reader" }
    : { kind: "none" };
}

export const Viewer = {
  of,
  canRead: (viewer: Viewer): boolean => viewer.kind !== "none",
  canPost: (viewer: Viewer): boolean => viewer.kind === "member",
  canManage: (viewer: Viewer): boolean =>
    viewer.kind === "member" && viewer.role !== "member",
} as const;
