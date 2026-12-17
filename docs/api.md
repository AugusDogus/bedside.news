# Posts API

Each page has its own API keys, made and revoked under the page's **Settings → API keys**. A key only works for its page.

The OpenAPI 3.1 document is at [`/api/openapi.json`](https://bedside.news/api/openapi.json). Its request and response schemas are generated from the zod schemas the endpoints validate with, so they stay in step with the code.

```sh
H="Authorization: Bearer $KEY"
API=https://bedside.news/api/pages/john
curl -H "$H" $API/posts                                    # list, newest first, with ids
curl -H "$H" -d '{"title":"…","body":"…"}' $API/posts
curl -H "$H" -d '{"title":"…","createdAt":"2026-10-24T14:23:00-05:00","notify":true}' $API/posts
curl -H "$H" -F 'post={"title":"…"}' -F photo=@picture.jpg -F 'alt=What it shows' $API/posts
curl -H "$H" -X PATCH -d '{"body":"…"}' $API/posts/42
curl -H "$H" -X DELETE $API/posts/42
curl -H "$H" -F photo=@another.jpg $API/posts/42/photos
curl -H "$H" -X DELETE $API/posts/42/photos/7
curl -H "$H" -X PUT -d '{"title":"…","url":"https://…","postId":42}' $API/pin
```

- `createdAt` is optional (defaults to now) and must include a timezone.
- `notify` (create only) defaults to `false`. A create answers `emailPaused: true` when `notify` was set but subscribers weren't emailed because the monthly email budget is used up. Devices are still notified.
- Bodies are plain text, but `[text](https://…)` renders as a link (http and https only).
- Unknown fields are rejected. Errors are `{ "error": { "code", "message", "field" } }`.
- A page can publish 50 posts a day, from the site and the API together. Past that, creating a post answers `429` with code `too_many_posts` and a `Retry-After` header.
- Changes show on the page immediately. Editing never re-sends notifications.

## MCP

AI assistants can use the same key over MCP (Streamable HTTP) at `https://bedside.news/api/mcp`. The key picks the page, so tools take no page argument.

```json
{
  "mcpServers": {
    "bedside-news": {
      "type": "http",
      "url": "https://bedside.news/api/mcp",
      "headers": { "Authorization": "Bearer <key>" }
    }
  }
}
```

Tools: `list_posts`, `get_post`, `create_post`, `update_post`, `delete_post`, `get_pin`, `set_pin`, `clear_pin`. They take the same fields as the REST bodies above and follow the same rules. Photos are REST-only for now.
