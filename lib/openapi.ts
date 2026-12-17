import "server-only";
import { z } from "zod";
import { BRAND } from "@/lib/brand";
import { PageApi } from "@/lib/page-api";
import { PHOTO_LIMITS } from "@/lib/photo-input";
import { PinInput } from "@/lib/pin-input";
import { PostInput } from "@/lib/post-input";
import { SiteUrl } from "@/lib/site-url";

// The OpenAPI 3.1 document for the posts API, served at /api/openapi.json.
// Request and response bodies are generated from the same zod schemas the
// endpoints parse with (lib/post-input.ts, lib/pin-input.ts) and answer with
// (lib/page-api.ts). The paths are listed here by hand: when you add or change
// a route under app/api/pages/[slug], update its entry below too.

type JsonSchema = Record<string, unknown>;

function schema(type: z.ZodType, io: "input" | "output"): JsonSchema {
  const generated: JsonSchema = z.toJSONSchema(type, {
    io,
    target: "draft-2020-12",
  });
  // OpenAPI 3.1 sets the dialect once for the whole document.
  delete generated.$schema;
  return generated;
}

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

const json = (body: JsonSchema) => ({
  content: { "application/json": { schema: body } },
});

const error = (description: string) => ({
  description,
  ...json(ref("Error")),
});

const ErrorJson = z.object({
  error: z.object({
    code: z.string().describe('Stable machine-readable code, e.g. "not_found".'),
    message: z.string().describe("What went wrong and what to do about it."),
    field: z
      .string()
      .nullable()
      .describe("The request field at fault, or null."),
  }),
});

const slugParam = {
  name: "slug",
  in: "path",
  required: true,
  description: 'The page\'s address, e.g. "john" for /john.',
  schema: { type: "string" },
};

const idParam = (name: string, description: string) => ({
  name,
  in: "path",
  required: true,
  description,
  schema: { type: "integer", minimum: 1 },
});

const postId = idParam("id", "A post id from listPosts.");

const auth = {
  401: error("Missing, invalid or revoked API key."),
  404: error("No such page for this key, or no such post."),
};

const photoForm = {
  type: "array",
  items: { type: "string", contentEncoding: "binary" },
  description: `JPEG, PNG or WebP, up to ${PHOTO_LIMITS.bytes / 1024 / 1024} MB each and ${PHOTO_LIMITS.perPost} per post.`,
};

const altForm = {
  type: "array",
  items: { type: "string", maxLength: PHOTO_LIMITS.alt },
  description: "Alt text for each photo, in the same order.",
};

function document() {
  return {
    openapi: "3.1.0",
    info: {
      title: `${BRAND} posts API`,
      version: "1",
      description:
        "Post updates to one page. Make an API key in the page's Settings → API keys; a key only works for its own page. Changes show on the page immediately, and editing never re-sends notifications.",
    },
    servers: [{ url: SiteUrl.origin() }],
    security: [{ apiKey: [] }],
    paths: {
      "/api/pages/{slug}/posts": {
        parameters: [slugParam],
        get: {
          operationId: "listPosts",
          summary: "List posts, newest first",
          responses: {
            200: {
              description: "Every post on the page.",
              ...json({
                type: "object",
                properties: { posts: { type: "array", items: ref("Post") } },
                required: ["posts"],
              }),
            },
            ...auth,
          },
        },
        post: {
          operationId: "createPost",
          summary: "Publish a post",
          description:
            "Send JSON, or multipart/form-data to attach photos. A page can publish 50 posts a day, from the site and the API together.",
          requestBody: {
            required: true,
            content: {
              "application/json": { schema: ref("CreatePost") },
              "multipart/form-data": {
                schema: {
                  type: "object",
                  properties: {
                    post: {
                      type: "string",
                      contentMediaType: "application/json",
                      contentSchema: ref("CreatePost"),
                      description: "The post's JSON.",
                    },
                    photo: photoForm,
                    alt: altForm,
                  },
                  required: ["post"],
                },
              },
            },
          },
          responses: {
            201: { description: "Published.", ...json(ref("CreatedPost")) },
            ...auth,
            422: error("The post or a photo isn't valid. Nothing was saved."),
            429: {
              ...error("Over the daily post limit."),
              headers: {
                "Retry-After": {
                  description: "Seconds until a post is allowed again.",
                  schema: { type: "integer" },
                },
              },
            },
          },
        },
      },
      "/api/pages/{slug}/posts/{id}": {
        parameters: [slugParam, postId],
        get: {
          operationId: "getPost",
          summary: "Get one post",
          responses: {
            200: {
              description: "The post.",
              ...json({
                type: "object",
                properties: { post: ref("Post") },
                required: ["post"],
              }),
            },
            ...auth,
          },
        },
        patch: {
          operationId: "updatePost",
          summary: "Edit a post",
          description: "Editing never re-sends notifications.",
          requestBody: { required: true, ...json(ref("UpdatePost")) },
          responses: {
            200: {
              description: "The edited post.",
              ...json({
                type: "object",
                properties: { post: ref("Post") },
                required: ["post"],
              }),
            },
            ...auth,
            422: error("The changes aren't valid. Nothing was saved."),
          },
        },
        delete: {
          operationId: "deletePost",
          summary: "Delete a post and its photos",
          responses: { 204: { description: "Deleted." }, ...auth },
        },
      },
      "/api/pages/{slug}/posts/{id}/photos": {
        parameters: [slugParam, postId],
        post: {
          operationId: "addPhotos",
          summary: "Add photos to a post",
          requestBody: {
            required: true,
            content: {
              "multipart/form-data": {
                schema: {
                  type: "object",
                  properties: { photo: photoForm, alt: altForm },
                  required: ["photo"],
                },
              },
            },
          },
          responses: {
            201: {
              description: "The added photos.",
              ...json({
                type: "object",
                properties: { photos: { type: "array", items: ref("Photo") } },
                required: ["photos"],
              }),
            },
            ...auth,
            415: error("The body isn't multipart/form-data."),
            422: error("A photo isn't valid, or the post would have too many."),
          },
        },
      },
      "/api/pages/{slug}/posts/{id}/photos/{photoId}": {
        parameters: [
          slugParam,
          postId,
          idParam("photoId", "A photo id from the post's photos."),
        ],
        delete: {
          operationId: "deletePhoto",
          summary: "Remove a photo from a post",
          responses: { 204: { description: "Removed." }, ...auth },
        },
      },
      "/api/pages/{slug}/pin": {
        parameters: [slugParam],
        get: {
          operationId: "getPin",
          summary: "Get the card pinned above the timeline",
          responses: {
            200: {
              description: "The pinned card, or null.",
              ...json({
                type: "object",
                properties: { pin: { anyOf: [ref("Pin"), { type: "null" }] } },
                required: ["pin"],
              }),
            },
            ...auth,
          },
        },
        put: {
          operationId: "setPin",
          summary: "Set or replace the pinned card",
          requestBody: { required: true, ...json(ref("SetPin")) },
          responses: {
            200: {
              description: "The pinned card.",
              ...json({
                type: "object",
                properties: { pin: ref("Pin") },
                required: ["pin"],
              }),
            },
            ...auth,
            422: error("The card isn't valid. Nothing changed."),
          },
        },
        delete: {
          operationId: "clearPin",
          summary: "Remove the pinned card",
          responses: {
            200: {
              description: "Whether there was a card to remove.",
              ...json({
                type: "object",
                properties: { removed: { type: "boolean" } },
                required: ["removed"],
              }),
            },
            ...auth,
          },
        },
      },
    },
    components: {
      securitySchemes: {
        apiKey: {
          type: "http",
          scheme: "bearer",
          description: "A page API key, starting with bn_.",
        },
      },
      schemas: {
        CreatePost: schema(PostInput.createSchema, "input"),
        UpdatePost: schema(PostInput.updateSchema, "input"),
        SetPin: schema(PinInput.apiSchema, "input"),
        Post: schema(PageApi.PostJson, "output"),
        Photo: schema(PageApi.PhotoJson, "output"),
        CreatedPost: schema(PageApi.CreatedPostJson, "output"),
        Pin: schema(PageApi.PinJson, "output"),
        Error: schema(ErrorJson, "output"),
      },
    },
  };
}

export const OpenApi = { document } as const;
