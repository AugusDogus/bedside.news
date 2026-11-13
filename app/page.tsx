import Link from "next/link";
import { Suspense } from "react";
import { NotifyLink } from "@/components/notify-link";
import { PostComposer } from "@/components/post-composer";
import { PinEditor } from "@/components/pin-editor";
import { PinnedCard } from "@/components/pinned-card";
import { Timeline } from "@/components/timeline";
import { Wordmark } from "@/components/wordmark";
import { Pins, type Pin } from "@/lib/pins";
import { Posts, type Post } from "@/lib/posts";
import { Push } from "@/lib/push";
import { currentRole } from "@/lib/session";
import { Sms } from "@/lib/sms";

const heroLink =
  "text-left text-[0.95rem] text-sage-deep/70 underline decoration-1 underline-offset-[0.2em] transition-colors hover:text-sage-deep";

export default function Home() {
  const vapidPublicKey = Push.publicKey();
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
        <Wordmark />
        <Suspense fallback={null}>
          <HeaderAction />
        </Suspense>
      </header>

      <section className="mx-auto w-full max-w-6xl px-6 pt-20 pb-20 md:pt-32 md:pb-28">
        <h1 className="font-serif text-[clamp(2.75rem,7vw,5.25rem)] leading-[0.98] font-medium text-balance">
          How <span className="text-sage">John</span> is doing.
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
          <Pinned />
          <Updates />
        </div>
      </section>
    </main>
  );
}

async function HeaderAction() {
  const role = await currentRole();
  if (role === "poster") {
    return <PostComposer canNotify={Push.isEnabled() || Sms.isEnabled()} />;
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

async function Updates() {
  const posts = await Posts.listNewestFirst();
  return <Timeline posts={posts} />;
}

async function Pinned() {
  const [pin, posts] = await Promise.all([Pins.get(), Posts.listNewestFirst()]);
  // The role check reads cookies, so only the edit control waits on it.
  const editor = (
    <Suspense fallback={null}>
      <PinEditorForPoster pin={pin} posts={posts} />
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
  pin,
  posts,
}: {
  pin: Pin | null;
  posts: Post[];
}) {
  if ((await currentRole()) !== "poster") return null;
  return (
    <PinEditor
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
