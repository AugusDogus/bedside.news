"use client";

import { useState, useSyncExternalStore } from "react";
import type { Post } from "@/db/schema";

type Order = "newest" | "oldest";

const dateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

const noopSubscribe = () => () => {};

// Dates are formatted in the reader's timezone, which the server doesn't know,
// so they render only once the client has hydrated.
function LocalDateTime({ date }: { date: Date }) {
  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  return (
    <time dateTime={date.toISOString()}>
      {isClient ? dateFormat.format(date) : " "}
    </time>
  );
}

export function Timeline({ posts }: { posts: Post[] }) {
  const [order, setOrder] = useState<Order>("newest");
  const ordered = order === "newest" ? posts : [...posts].reverse();

  return (
    <div>
      <div className="mb-10 flex items-center justify-between gap-4 text-sm text-muted-foreground">
        <span>
          {posts.length} {posts.length === 1 ? "update" : "updates"}
        </span>
        {posts.length > 1 && (
          <button
            type="button"
            onClick={() => setOrder(order === "newest" ? "oldest" : "newest")}
            className="text-[0.85rem] font-medium text-clay-dark/60 underline decoration-1 underline-offset-[0.2em] transition-colors hover:text-clay-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-clay-dark"
          >
            {order === "newest" ? "Oldest first" : "Newest first"}
          </button>
        )}
      </div>

      {posts.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          No updates yet.
        </p>
      ) : (
        <div className="relative">
          <div
            aria-hidden
            className="timeline-spine absolute top-0 bottom-0 left-[7px] md:left-1/2 md:-translate-x-1/2"
          />
          <ol>
            {ordered.map((post) => (
              <li
                key={post.id}
                className="group relative pb-14 pl-10 last:pb-4 md:pl-0 md:odd:mr-[calc(50%+3rem)] md:odd:text-right md:even:ml-[calc(50%+3rem)]"
              >
                <span
                  aria-hidden
                  className="absolute top-1 left-0 size-4 rounded-full border-2 border-clay bg-surface md:group-odd:left-auto md:group-odd:-right-[calc(3rem+8px)] md:group-even:-left-[calc(3rem+8px)]"
                />
                <article>
                  <p className="text-sm font-semibold leading-6 text-muted-foreground">
                    <LocalDateTime date={post.createdAt} />
                  </p>
                  <h2 className="mt-3 font-serif text-[1.7rem] leading-[1.14] font-medium text-balance md:text-[1.8rem]">
                    {post.title}
                  </h2>
                  {post.body && (
                    <p className="mt-4 text-base leading-7 whitespace-pre-wrap text-ink-soft">
                      {post.body}
                    </p>
                  )}
                  <p className="mt-4 text-sm text-muted-foreground">
                    {post.author}
                  </p>
                </article>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
