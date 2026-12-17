import { createMcpHandler } from "@modelcontextprotocol/server";
import { Mcp } from "@/lib/mcp";
import { authorizeKey } from "@/lib/posts-api";

// The MCP server (lib/mcp.ts), over Streamable HTTP. Authenticate with a page
// API key as "Authorization: Bearer <key>"; the key picks the page.
async function handle(request: Request): Promise<Response> {
  const authorized = await authorizeKey(request);
  if (!authorized.ok) return authorized.response;
  const { page } = authorized;
  const handler = createMcpHandler(() => Mcp.serverFor(page), {
    // No tool streams progress, so every answer is one JSON body.
    responseMode: "json",
  });
  return handler.fetch(request);
}

export { handle as GET, handle as POST, handle as DELETE };
