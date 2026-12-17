import { cookies } from "next/headers";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { NotifyLink } from "@/components/notify-link";
import { PageTheme } from "@/components/page-theme";
import { PostComposer } from "@/components/post-composer";
import { PinEditor } from "@/components/pin-editor";
import { PinnedCard } from "@/components/pinned-card";
import { Timeline } from "@/components/timeline";
import { Wordmark } from "@/components/wordmark";
import { Email } from "@/lib/email";
import { PageRoute } from "@/lib/page-route";
import type { Page } from "@/lib/pages";
import { Pins, type Pin } from "@/lib/pins";
import { Posts, type Post } from "@/lib/posts";
import { Push } from "@/lib/push";
import { ReaderVisit } from "@/lib/reader-visit";
import { ReturnPath } from "@/lib/return-path";
import { Viewer } from "@/lib/viewer";

const heroLink =
  "text-left text-[0.95rem] text-tint-deep/70 underline decoration-1 underline-offset-[0.2em] transition-colors hover:text-tint-deep";

// The address and who's viewing are only known per request, so the page
// renders behind a boundary. Its settings, posts and pin are cached.
export default function TimelinePage({ params }: PageProps<"/[slug]">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        {params.then(({ slug }) => (
          <PageView rawSlug={slug} />
        ))}
      </Suspense>
    </main>
  );
}

async function PageView({ rawSlug }: { rawSlug: string }) {
  const { page, viewer } = await PageRoute.readable(rawSlug);
  const vapidPublicKey = Push.publicKey();

  return (
    <PageTheme color={page.color}>
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
        <Wordmark title={page.title} />
        <HeaderAction page={page} viewer={viewer} />
      </header>

      <section className="mx-auto w-full max-w-6xl px-6 pt-20 pb-20 md:pt-32 md:pb-28">
        <h1 className="font-serif text-[clamp(2.75rem,7vw,5.25rem)] leading-[0.98] font-medium text-balance">
          How <span className="text-tint">{page.name}</span> is doing.
        </h1>
        <div className="mt-6 flex flex-col items-start gap-2">
          {vapidPublicKey !== null ? (
            <NotifyLink
              slug={page.slug}
              vapidPublicKey={vapidPublicKey}
              linkClassName={heroLink}
            />
          ) : (
            Email.isEnabled() && (
              <Link href={`/${page.slug}/notifications`} className={heroLink}>
                Get notified about new updates
              </Link>
            )
          )}
        </div>
      </section>

      <section className="flex-1 bg-linear-to-b from-background to-surface to-40%">
        <div className="mx-auto w-full max-w-5xl px-6 pb-24">
          <Pinned page={page} viewer={viewer} />
          <Updates page={page} viewer={viewer} />
        </div>
      </section>
    </PageTheme>
  );
}

const headerLink =
  "shrink-0 text-sm text-muted-foreground transition-colors hover:text-foreground";

function HeaderAction({ page, viewer }: { page: Page; viewer: Viewer }) {
  if (Viewer.canPost(viewer)) {
    return (
      <div className="flex items-center gap-4">
        <Link href="/pages" className={`${headerLink} hidden sm:inline`}>
          Your pages
        </Link>
        <Link href={`/${page.slug}/settings`} className={headerLink}>
          Settings
        </Link>
        <PostComposer
          slug={page.slug}
          canNotify={Push.isEnabled() || Email.isEnabled()}
        />
      </div>
    );
  }
  return (
    <Link
      href={ReturnPath.signInHref("/login", `/${page.slug}`)}
      className={headerLink}
    >
      Post an update
    </Link>
  );
}

// Readers start oldest first and switch to newest first when they come back
// (lib/reader-visit.ts). People who post always see the newest first.
async function Updates({ page, viewer }: { page: Page; viewer: Viewer }) {
  const [posts, reader] = await Promise.all([
    Posts.listNewestFirst(page.id),
    readerOf(page, viewer),
  ]);
  return <Timeline posts={posts} timeZone={page.timeZone} reader={reader} />;
}

async function readerOf(page: Page, viewer: Viewer) {
  if (Viewer.canPost(viewer)) return null;
  const cookie = (await cookies()).get(ReaderVisit.COOKIE)?.value;
  // The visit depends on the current time, so it's never prerendered.
  await connection();
  return { slug: page.slug, visit: ReaderVisit.parse(cookie, Date.now()) };
}

async function Pinned({ page, viewer }: { page: Page; viewer: Viewer }) {
  const [pin, posts] = await Promise.all([
    Pins.get(page.id),
    Posts.listNewestFirst(page.id),
  ]);
  const editor = Viewer.canPost(viewer) ? (
    <PinEditorFor page={page} pin={pin} posts={posts} />
  ) : null;
  if (pin === null) return editor;
  const readMorePostId =
    pin.postId !== null && posts.some((post) => post.id === pin.postId)
      ? pin.postId
      : null;
  return (
    <PinnedCard pin={pin} readMorePostId={readMorePostId} editor={editor} />
  );
}

function PinEditorFor({
  page,
  pin,
  posts,
}: {
  page: Page;
  pin: Pin | null;
  posts: Post[];
}) {
  return (
    <PinEditor
      slug={page.slug}
      timeZone={page.timeZone}
      pin={
        pin && {
          title: pin.title,
          subtitle: pin.subtitle,
          url: pin.url,
          postId: pin.postId,
        }
      }
      posts={posts.map((post) => ({
        id: post.id,
        title: post.title,
        createdAt: post.createdAt.toISOString(),
      }))}
    />
  );
}
