import Link from "next/link";
import { Suspense } from "react";
import { PostComposer } from "@/components/post-composer";
import { Timeline } from "@/components/timeline";
import { Wordmark } from "@/components/wordmark";
import { Posts } from "@/lib/posts";
import { currentRole } from "@/lib/session";
import { Sms } from "@/lib/sms";

export default function Home() {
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
        {Sms.isEnabled() && (
          <Link
            href="/subscribe"
            className="mt-6 inline-block text-[0.95rem] text-sage-deep/70 underline decoration-1 underline-offset-[0.2em] transition-colors hover:text-sage-deep"
          >
            Get a text when there&apos;s a new update
          </Link>
        )}
      </section>

      <section className="flex-1 bg-linear-to-b from-background to-surface to-40%">
        <div className="mx-auto w-full max-w-5xl px-6 pb-24">
          <Updates />
        </div>
      </section>
    </main>
  );
}

async function HeaderAction() {
  const role = await currentRole();
  if (role === "poster") return <PostComposer canText={Sms.isEnabled()} />;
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
