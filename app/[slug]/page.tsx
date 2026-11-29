import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NotifyLink } from "@/components/notify-link";
import { PostComposer } from "@/components/post-composer";
import { PinEditor } from "@/components/pin-editor";
import { PinnedCard } from "@/components/pinned-card";
import { Timeline } from "@/components/timeline";
import { Wordmark } from "@/components/wordmark";
import { Pages, type Page } from "@/lib/pages";
import { Pins, type Pin } from "@/lib/pins";
import { Posts, type Post } from "@/lib/posts";
import { Push } from "@/lib/push";
import { currentRole } from "@/lib/session";
import { Slug } from "@/lib/slug";
import { Sms } from "@/lib/sms";

const heroLink =
  "text-left text-[0.95rem] text-sage-deep/70 underline decoration-1 underline-offset-[0.2em] transition-colors hover:text-sage-deep";

// The address is only known per request, so the page renders behind a
// boundary. Its settings, posts and pin are cached, so it streams quickly.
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
  const slug = Slug.parse(rawSlug);
  const page = slug === null ? null : await Pages.bySlug(slug);
  if (page === null) notFound();
  const vapidPublicKey = Push.publicKey();

  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
        <Wordmark title={page.title} />
        <Suspense fallback={null}>
          <HeaderAction page={page} />
        </Suspense>
      </header>

      <section className="mx-auto w-full max-w-6xl px-6 pt-20 pb-20 md:pt-32 md:pb-28">
        <h1 className="font-serif text-[clamp(2.75rem,7vw,5.25rem)] leading-[0.98] font-medium text-balance">
          How <span className="text-sage">{page.name}</span> is doing.
        </h1>
        <div className="mt-6 flex flex-col items-start gap-2">
          {vapidPublicKey !== null && (
            <NotifyLink
              vapidPublicKey={vapidPublicKey}
              linkClassName={heroLink}
            />
          )}
          {Sms.isEnabled() && (
            <Link href="/subscribe" className={heroLink}>
              Get a text when there&apos;s a new update
            </Link>
          )}
        </div>
      </section>

      <section className="flex-1 bg-linear-to-b from-background to-surface to-40%">
        <div className="mx-auto w-full max-w-5xl px-6 pb-24">
          <Pinned page={page} />
          <Updates page={page} />
        </div>
      </section>
    </>
  );
}

async function HeaderAction({ page }: { page: Page }) {
  const role = await currentRole();
  if (role === "poster") {
    return (
      <PostComposer
        slug={page.slug}
        canNotify={Push.isEnabled() || Sms.isEnabled()}
      />
    );
  }
  return (
    <Link
      href="/enter"
      className="shrink-0 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      Post an update
    </Link>
  );
}

async function Updates({ page }: { page: Page }) {
  const posts = await Posts.listNewestFirst(page.id);
  return <Timeline posts={posts} />;
}

async function Pinned({ page }: { page: Page }) {
  const [pin, posts] = await Promise.all([
    Pins.get(page.id),
    Posts.listNewestFirst(page.id),
  ]);
  // The role check reads cookies, so only the edit control waits on it.
  const editor = (
    <Suspense fallback={null}>
      <PinEditorForPoster slug={page.slug} pin={pin} posts={posts} />
    </Suspense>
  );
  if (pin === null) return editor;
  const readMorePostId =
    pin.postId !== null && posts.some((post) => post.id === pin.postId)
      ? pin.postId
      : null;
  return (
    <PinnedCard pin={pin} readMorePostId={readMorePostId} editor={editor} />
  );
}

async function PinEditorForPoster({
  slug,
  pin,
  posts,
}: {
  slug: string;
  pin: Pin | null;
  posts: Post[];
}) {
  if ((await currentRole()) !== "poster") return null;
  return (
    <PinEditor
      slug={slug}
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
