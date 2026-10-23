"use client";

import { useState, useSyncExternalStore } from "react";
import type { Post } from "@/db/schema";

type Order = "newest" | "oldest";

const dateFormat = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const timeFormat = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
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
      {isClient
        ? `${dateFormat.format(date)} · ${timeFormat.format(date)}`
        : " "}
    </time>
  );
}

export function Timeline({ posts }: { posts: Post[] }) {
  const [order, setOrder] = useState<Order>("newest");
  const ordered = order === "newest" ? posts : [...posts].reverse();

  if (posts.length === 0) {
    return (
      <p className="py-10 text-center font-serif text-xl text-muted-foreground italic">
        No updates yet.
      </p>
    );
  }

  return (
    <div>
      <div className="mb-10 flex h-6 justify-start pl-10 md:justify-center md:pl-0">
        {posts.length > 1 && (
          <button
            type="button"
            onClick={() => setOrder(order === "newest" ? "oldest" : "newest")}
            className="text-[0.85rem] font-medium text-sage-deep/60 underline decoration-1 underline-offset-[0.2em] transition-colors hover:text-sage-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-deep"
          >
            {order === "newest" ? "Oldest first" : "Newest first"}
          </button>
        )}
      </div>

      <div className="relative">
        <div
          aria-hidden
          className="timeline-spine absolute top-0 bottom-0 left-[5px] md:left-1/2 md:-translate-x-1/2"
        />
        <ol>
          {ordered.map((post, index) => (
            <li
              key={post.id}
              style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
              className="timeline-entry group relative pb-16 pl-10 last:pb-6 md:pl-0 md:odd:mr-[calc(50%+3rem)] md:odd:text-right md:even:ml-[calc(50%+3rem)]"
            >
              <span
                aria-hidden
                className="absolute top-[0.375rem] left-0 size-3 rounded-full bg-sage shadow-[0_0_0_5px_color-mix(in_srgb,var(--sage)_16%,transparent)] md:group-odd:left-auto md:group-odd:-right-[calc(3rem+6px)] md:group-even:-left-[calc(3rem+6px)]"
              />
              <span
                aria-hidden
                className="timeline-branch absolute top-[11px] hidden w-8 md:block md:group-odd:-right-10 md:group-even:-left-10"
              />
              <article>
                <p className="text-sm leading-6 font-semibold text-muted-foreground">
                  <LocalDateTime date={post.createdAt} />
                </p>
                <h2 className="mt-3 font-serif text-[1.75rem] leading-[1.15] font-medium text-balance md:text-[1.9rem]">
                  {post.title}
                </h2>
                {post.body && (
                  <p className="mt-4 font-serif text-[1.0625rem] leading-[1.7] whitespace-pre-wrap text-ink-soft">
                    {post.body}
                  </p>
                )}
              </article>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
