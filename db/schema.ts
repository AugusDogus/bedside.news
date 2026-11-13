import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const posts = sqliteTable("posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export type Post = typeof posts.$inferSelect;
export type NewPost = typeof posts.$inferInsert;

// The card pinned above the timeline. At most one row: id is always 1.
export const pins = sqliteTable("pins", {
  id: integer("id").primaryKey(),
  title: text("title").notNull(),
  subtitle: text("subtitle").notNull(),
  url: text("url").notNull(),
  // The post the card's "Read more" jumps to. Not a foreign key: a deleted
  // post just hides the link.
  postId: integer("post_id"),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export type Pin = typeof pins.$inferSelect;

export const subscriberStatuses = ["active", "opted_out"] as const;

// People who asked for a text when a new update is posted.
export const subscribers = sqliteTable("subscribers", {
  // E.164, e.g. +18505550123
  phone: text("phone").primaryKey(),
  // "opted_out" is set when they text STOP; texting START makes them active again.
  status: text("status", { enum: subscriberStatuses }).notNull(),
  // When they checked the consent box on the subscribe form.
  consentedAt: integer("consented_at", { mode: "timestamp_ms" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" }).notNull(),
});

export type Subscriber = typeof subscribers.$inferSelect;

// Browsers/devices that turned on push notifications. One row per device.
export const pushSubscriptions = sqliteTable("push_subscriptions", {
  // The push service URL for this device; unique per subscription.
  endpoint: text("endpoint").primaryKey(),
  // Encryption keys from the browser's PushSubscription (base64url).
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
});

export type PushSubscriptionRow = typeof pushSubscriptions.$inferSelect;
