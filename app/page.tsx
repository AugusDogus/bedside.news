import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { PostComposer } from "@/components/post-composer";
import { Timeline } from "@/components/timeline";
import { Wordmark } from "@/components/wordmark";
import { Posts } from "@/lib/posts";
import { currentRole } from "@/lib/session";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-6">
        <Wordmark />
        <Suspense fallback={null}>
          <HeaderAction />
        </Suspense>
      </header>

      <section className="mx-auto w-full max-w-6xl px-6 pt-20 pb-20 md:pt-32 md:pb-28">
        <h1 className="font-serif text-[clamp(2.75rem,7vw,5.25rem)] leading-[0.98] font-medium text-balance">
          How <span className="text-clay">John</span> is doing.
        </h1>
        <p className="mt-6 max-w-md text-lg text-ink-soft">
          Health updates from friends, all in one place.
        </p>
      </section>

      <section className="flex-1 bg-linear-to-b from-background to-surface to-40%">
        <div className="mx-auto w-full max-w-5xl px-6 pb-24">
          <Suspense
            fallback={
              <p className="text-center text-sm text-muted-foreground">
                Loading updates…
              </p>
            }
          >
            <Updates />
          </Suspense>
        </div>
      </section>
    </main>
  );
}

async function HeaderAction() {
  const role = await currentRole();
  if (role === "poster") return <PostComposer />;
  return (
    <Link
      href="/enter"
      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      Post an update
    </Link>
  );
}

async function Updates() {
  await connection();
  const posts = await Posts.listNewestFirst();
  return <Timeline posts={posts} />;
}
