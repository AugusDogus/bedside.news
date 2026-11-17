"use client";

import { useState } from "react";
import type { PhotoMeta } from "@/lib/photo-input";
import { PostBody } from "@/lib/post-body";
import type { PostWithPhotos } from "@/lib/posts";

type Order = "newest" | "oldest";

// Times are shown in one fixed timezone so the server-rendered page matches
// what the browser renders, with no blank dates while the page loads.
const TIME_ZONE = "America/Chicago";

const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: TIME_ZONE,
});

const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: TIME_ZONE,
  timeZoneName: "short",
});

function PostDate({ date }: { date: Date }) {
  return (
    <time dateTime={date.toISOString()}>
      {dateFormat.format(date)} · {timeFormat.format(date)}
    </time>
  );
}

function PostBodyText({ body }: { body: string }) {
  return PostBody.parse(body).map((segment, index) =>
    segment.kind === "text" ? (
      segment.text
    ) : (
      <a
        key={index}
        href={segment.href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-sage-deep underline decoration-1 underline-offset-[0.2em] transition-colors hover:text-foreground"
      >
        {segment.text}
      </a>
    ),
  );
}

// Each photo opens full size in a new tab. Plain <img> rather than next/image:
// the optimizer fetches images without the visitor's cookie, and /photos is
// behind the site password. Photos are already resized when uploaded.
function PostPhotos({ photos, title }: { photos: PhotoMeta[]; title: string }) {
  const single = photos.length === 1;
  return (
    <div className={single ? "mt-5" : "mt-5 grid grid-cols-2 gap-2"}>
      {photos.map((photo) => (
        <a
          key={photo.id}
          href={`/photos/${photo.id}`}
          target="_blank"
          rel="noopener"
          className="block overflow-hidden rounded-2xl bg-surface outline-offset-4 focus-visible:outline-2 focus-visible:outline-sage-deep"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- see PostPhotos */}
          <img
            src={`/photos/${photo.id}`}
            alt={photo.alt || `Photo from the update "${title}"`}
            width={photo.width}
            height={photo.height}
            loading="lazy"
            decoding="async"
            className={
              single ? "h-auto w-full" : "aspect-square w-full object-cover"
            }
          />
        </a>
      ))}
    </div>
  );
}

export function Timeline({ posts }: { posts: PostWithPhotos[] }) {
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
              id={`post-${post.id}`}
              style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
              className="timeline-entry group relative scroll-mt-8 pb-16 pl-10 last:pb-6 md:pl-0 md:odd:mr-[calc(50%+3rem)] md:odd:text-right md:even:ml-[calc(50%+3rem)]"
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
                  <PostDate date={post.createdAt} />
                </p>
                <h2 className="mt-3 font-serif text-[1.75rem] leading-[1.15] font-medium text-balance md:text-[1.9rem]">
                  {post.title}
                </h2>
                {post.body && (
                  <p className="mt-4 font-serif text-[1.0625rem] leading-[1.7] whitespace-pre-wrap text-ink-soft">
                    <PostBodyText body={post.body} />
                  </p>
                )}
                {post.photos.length > 0 && (
                  <PostPhotos photos={post.photos} title={post.title} />
                )}
              </article>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
