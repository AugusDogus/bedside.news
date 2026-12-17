import { z } from "zod";

// Shared pieces for parsing API request bodies with zod. The same schemas back
// the REST endpoints, the OpenAPI document (lib/openapi.ts) and the MCP tools
// (lib/mcp.ts), so the three can't disagree about what a request looks like.

// `field` is the JSON field to blame (an unknown one included), or null when
// the failure isn't tied to one field.
export type ApiInputError = { field: string | null; message: string };

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

// A JSON object that rejects unknown fields, so typos like "content" fail
// loudly instead of being dropped.
function object<Shape extends z.ZodRawShape>(shape: Shape) {
  const allowed = Object.keys(shape).join(", ");
  return z.strictObject(shape, {
    error: (issue) =>
      issue.code === "unrecognized_keys"
        ? `Unknown field(s): ${issue.keys.join(", ")}. Allowed: ${allowed}.`
        : "Send a JSON object.",
  });
}

// The first problem, as the field it's about and a message for the caller.
function firstError(error: z.ZodError): ApiInputError {
  const issue = error.issues[0];
  if (issue === undefined) return { field: null, message: "Invalid input." };
  if (issue.code === "unrecognized_keys") {
    return { field: issue.keys[0] ?? null, message: issue.message };
  }
  const key = issue.path[0];
  return {
    field: typeof key === "string" ? key : null,
    message: issue.message,
  };
}

function parse<S extends z.ZodType>(
  schema: S,
  json: unknown,
): Result<z.output<S>, ApiInputError> {
  const result = schema.safeParse(json);
  return result.success
    ? { ok: true, value: result.data }
    : { ok: false, error: firstError(result.error) };
}

// A string field whose missing value and wrong type get their own messages.
function string(field: string, missing: string) {
  return z.string({
    error: (issue) =>
      issue.input === undefined ? missing : `"${field}" must be a string.`,
  });
}

export const ApiInput = { object, parse, firstError, string } as const;
