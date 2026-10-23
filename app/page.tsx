import { connection } from "next/server";
import { Suspense } from "react";
import { PostComposer } from "@/components/post-composer";
import { Timeline } from "@/components/timeline";
import { Posts } from "@/lib/posts";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto w-full max-w-4xl px-6 pt-24 pb-16 md:pt-32 md:pb-20">
        <h1 className="font-serif text-[clamp(2.75rem,8vw,4.5rem)] leading-[0.95] font-medium">
          John
        </h1>
        <p className="mt-5 max-w-md text-lg text-ink-soft">
          Updates on how John is doing, from friends.
        </p>
        <div className="mt-8">
          <PostComposer />
        </div>
      </header>

      <section className="flex-1 bg-surface">
        <div className="mx-auto w-full max-w-4xl px-6 py-12 md:py-16">
          <Suspense
            fallback={
              <p className="text-sm text-muted-foreground">Loading updates…</p>
            }
          >
            <Updates />
          </Suspense>
        </div>
      </section>
    </main>
  );
}

async function Updates() {
  await connection();
  const posts = await Posts.listNewestFirst();
  return <Timeline posts={posts} />;
}
