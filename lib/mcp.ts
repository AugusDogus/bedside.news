import "server-only";
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { BRAND } from "@/lib/brand";
import { PageApi, type ApiFailure } from "@/lib/page-api";
import type { Page } from "@/lib/pages";
import { PinInput } from "@/lib/pin-input";
import { PostInput } from "@/lib/post-input";
import { SiteUrl } from "@/lib/site-url";

// The MCP server at /api/mcp. A page's API key picks the page, so the tools
// take no page argument. Tools run the same operations as the REST endpoints
// (lib/page-api.ts) with the same input schemas. Photos are REST-only for now:
// they need multipart uploads.

const PostId = z.number().int().positive().describe("A post id from list_posts.");

function toolError(failure: ApiFailure) {
  return {
    isError: true as const,
    content: [{ type: "text" as const, text: failure.message }],
  };
}

function instructions(page: Page): string {
  return [
    `Tools for the ${BRAND} page "${page.title}" at ${SiteUrl.absolute(`/${page.slug}`)}, where family and friends read health updates about ${page.name}.`,
    page.viewerPassword === ""
      ? "The page has no reader password, so anyone with its link can read what you post."
      : "Readers need the page's password to see posts.",
    "Posts show on the page immediately. create_post only notifies subscribers when notify is true, so leave it false unless the person asks to notify people. Editing never re-sends notifications.",
  ].join(" ");
}

function serverFor(page: Page): McpServer {
  const server = new McpServer(
    { name: "bedside-news", version: "1.0.0" },
    { instructions: instructions(page) },
  );

  server.registerTool(
    "list_posts",
    {
      title: "List posts",
      description: "Every post on the page, newest first, with ids.",
      outputSchema: z.object({ posts: z.array(PageApi.PostJson) }),
      annotations: { readOnlyHint: true },
    },
    async () => ({ structuredContent: { posts: await PageApi.listPosts(page) } }),
  );

  server.registerTool(
    "get_post",
    {
      title: "Get a post",
      inputSchema: z.object({ id: PostId }),
      outputSchema: z.object({ post: PageApi.PostJson }),
      annotations: { readOnlyHint: true },
    },
    async ({ id }) => {
      const post = await PageApi.getPost(page, id);
      return post.ok
        ? { structuredContent: { post: post.value } }
        : toolError(post.error);
    },
  );

  server.registerTool(
    "create_post",
    {
      title: "Publish a post",
      description:
        "Publishes an update on the page right away. A page can publish 50 posts a day.",
      inputSchema: PostInput.createSchema,
      outputSchema: PageApi.CreatedPostJson,
      annotations: { destructiveHint: false, openWorldHint: true },
    },
    async (input) => {
      const created = await PageApi.createPost(
        page,
        { ...input, createdAt: input.createdAt ?? null },
        [],
        "mcp",
      );
      return created.ok
        ? { structuredContent: created.value }
        : toolError(created.error);
    },
  );

  server.registerTool(
    "update_post",
    {
      title: "Edit a post",
      description: "Changes a post's title, body or time. Never re-sends notifications.",
      inputSchema: z.object({ id: PostId, changes: PostInput.updateSchema }),
      outputSchema: z.object({ post: PageApi.PostJson }),
      annotations: { destructiveHint: false, idempotentHint: true },
    },
    async ({ id, changes }) => {
      const post = await PageApi.updatePost(page, id, changes);
      return post.ok
        ? { structuredContent: { post: post.value } }
        : toolError(post.error);
    },
  );

  server.registerTool(
    "delete_post",
    {
      title: "Delete a post",
      description: "Deletes a post and its photos. This can't be undone.",
      inputSchema: z.object({ id: PostId }),
      outputSchema: z.object({ deleted: z.literal(true) }),
      annotations: { destructiveHint: true, idempotentHint: true },
    },
    async ({ id }) => {
      const removed = await PageApi.deletePost(page, id);
      return removed.ok
        ? { structuredContent: { deleted: true as const } }
        : toolError(removed.error);
    },
  );

  server.registerTool(
    "get_pin",
    {
      title: "Get the pinned card",
      description: "The link card pinned above the timeline, or null.",
      outputSchema: z.object({ pin: PageApi.PinJson.nullable() }),
      annotations: { readOnlyHint: true },
    },
    async () => ({ structuredContent: { pin: await PageApi.getPin(page) } }),
  );

  server.registerTool(
    "set_pin",
    {
      title: "Pin a link card",
      description:
        "Sets or replaces the link card pinned above the timeline, e.g. a fundraiser or meal train.",
      inputSchema: PinInput.apiSchema,
      outputSchema: z.object({ pin: PageApi.PinJson }),
      annotations: { destructiveHint: false, idempotentHint: true },
    },
    async (input) => {
      const pin = await PageApi.setPin(page, input);
      return pin.ok
        ? { structuredContent: { pin: pin.value } }
        : toolError(pin.error);
    },
  );

  server.registerTool(
    "clear_pin",
    {
      title: "Remove the pinned card",
      outputSchema: z.object({ removed: z.boolean() }),
      annotations: { destructiveHint: true, idempotentHint: true },
    },
    async () => ({
      structuredContent: { removed: await PageApi.clearPin(page) },
    }),
  );

  return server;
}

export const Mcp = { serverFor } as const;
