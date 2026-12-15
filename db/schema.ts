import {
  blob,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";

import { organization } from "./auth-schema";

export * from "./auth-schema";

// A person's updates page. Its name and address (slug) live on the Better Auth
// organization with the same id; this row holds the page's own settings.
export const pages = sqliteTable("pages", {
  id: text("id")
    .primaryKey()
    .references(() => organization.id, { onDelete: "cascade" }),
  // Shown in the header, link previews and notifications, e.g. "John's Health Updates".
  title: text("title").notNull(),
  // The shared password readers enter. Kept as typed so owners can see and
  // share it; compared case-insensitively (lib/access.ts). Empty when the
  // page has no password and anyone with the link can read it.
  viewerPassword: text("viewer_password").notNull(),
  // IANA zone that post times are shown in, e.g. America/Chicago.
  timeZone: text("time_zone").notNull(),
  // Accent color the owner picked, one of lib/page-color.ts.
  color: text("color").notNull().default("blue"),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

export type PageRow = typeof pages.$inferSelect;

export const posts = sqliteTable(
  "posts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    pageId: text("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    body: text("body").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .notNull()
      .$defaultFn(() => new Date()),
  },
  (table) => [index("posts_page_id_idx").on(table.pageId)],
);

export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;

// Photos shown under a post. Kept in the database, re-encoded with metadata
// (GPS, camera) stripped, so they sit behind the site password like the posts.
export const photos = sqliteTable(
  "photos",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    postId: integer("post_id")
      .notNull()
      .references(() => posts.id, { onDelete: "cascade" }),
    contentType: text("content_type").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    // Describes the photo for screen readers; empty falls back to the post title.
    alt: text("alt").notNull(),
    data: blob("data", { mode: "buffer" }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [index("photos_post_id_idx").on(table.postId)],
);

export type PhotoRow = typeof photos.$inferSelect;

// The card pinned above a page's timeline. At most one per page.
export const pins = sqliteTable("pins", {
  pageId: text("page_id")
    .primaryKey()
    .references(() => pages.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull(),
  url: text("url").notNull(),
  // The post the card's "Read more" jumps to. Not a foreign key: a deleted
  // post just hides the link.
  postId: integer("post_id"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export type Pin = typeof pins.$inferSelect;

export const subscriberStatuses = ["pending", "confirmed"] as const;

// People who asked for an email when a page has a new update. A row starts
// "pending" until they open the confirmation link, and only confirmed rows get
// updates. Unsubscribing deletes the row.
export const subscribers = sqliteTable(
  "subscribers",
  {
    // Trimmed and lowercased (lib/email-address.ts).
    email: text("email").notNull(),
    pageId: text("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    status: text("status", { enum: subscriberStatuses }).notNull(),
    // When the confirmation email was last sent; limits resends.
    requestedAt: integer("requested_at", { mode: "timestamp_ms" }).notNull(),
    confirmedAt: integer("confirmed_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    primaryKey({ columns: [table.email, table.pageId] }),
    index("subscribers_page_id_idx").on(table.pageId),
  ],
);

export type Subscriber = typeof subscribers.$inferSelect;

// Devices that turned on push notifications for a page. One browser has one
// push endpoint, shared by every page it follows, so rows are per endpoint
// and page.
export const pushSubscriptions = sqliteTable(
  "push_subscriptions",
  {
    // The push service URL for this device.
    endpoint: text("endpoint").notNull(),
    pageId: text("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    // Encryption keys from the browser's PushSubscription (base64url).
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.endpoint, table.pageId] }),
    index("push_subscriptions_page_id_idx").on(table.pageId),
  ],
);

export type PushSubscriptionRow = typeof pushSubscriptions.$inferSelect;

// Keys scripts use for a page's API (/api/pages/[slug]/...). Only a hash is
// kept; the key itself is shown once, when it's created.
export const apiKeys = sqliteTable(
  "api_keys",
  {
    id: text("id").primaryKey(),
    pageId: text("page_id")
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    // What it's for, e.g. "Mom's shortcut".
    label: text("label").notNull(),
    // SHA-256 of the key, hex.
    keyHash: text("key_hash").notNull().unique(),
    // The key's first characters, so people can tell keys apart.
    start: text("start").notNull(),
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    lastUsedAt: integer("last_used_at", { mode: "timestamp_ms" }),
  },
  (table) => [index("api_keys_page_id_idx").on(table.pageId)],
);

export type ApiKeyRow = typeof apiKeys.$inferSelect;

// Fixed-window counters for rate limits (lib/rate-counter.ts): wrong
// reader-password guesses, subscribe and invitation emails, push sign-ups,
// posts. A row whose window has ended counts as zero and may be deleted.
export const rateCounters = sqliteTable("rate_counters", {
  // "<what>:<scope>", e.g. "guess-ip:<page id>:<ip>" (see each caller).
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  windowEndsAt: integer("window_ends_at", { mode: "timestamp_ms" }).notNull(),
});

// Emails sent, so the site stays inside Nightmail's free tier
// (lib/email-budget.ts). Rows are ("YYYY-MM-DD", kind) per day and kind, plus
// ("YYYY-MM", "all") with the month's total across kinds.
export const emailCounts = sqliteTable(
  "email_counts",
  {
    period: text("period").notNull(),
    kind: text("kind").notNull(),
    count: integer("count").notNull(),
  },
  (table) => [primaryKey({ columns: [table.period, table.kind] })],
);
