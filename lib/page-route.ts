import "server-only";
import { notFound, redirect } from "next/navigation";
import { Pages, type Page } from "@/lib/pages";
import { Viewer } from "@/lib/viewer";

// For routes under /[slug]. Read the request, so call them behind <Suspense>.

// The page at the [slug] segment, or the not-found page.
async function page(rawSlug: string): Promise<Page> {
  const found = await Pages.find(rawSlug);
  if (found === null) notFound();
  return found;
}

// The page and who is viewing it, sending people without access to the
// page's password screen first.
async function readable(
  rawSlug: string,
): Promise<{ page: Page; viewer: Viewer }> {
  const found = await page(rawSlug);
  const viewer = await Viewer.of(found);
  if (!Viewer.canRead(viewer)) redirect(`/${found.slug}/enter`);
  return { page: found, viewer };
}

export const PageRoute = { page, readable } as const;
