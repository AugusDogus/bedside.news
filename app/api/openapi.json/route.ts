import { OpenApi } from "@/lib/openapi";

// GET /api/openapi.json: the posts API's OpenAPI document (lib/openapi.ts).
export function GET(): Response {
  return Response.json(OpenApi.document(), {
    headers: { "Access-Control-Allow-Origin": "*" },
  });
}
