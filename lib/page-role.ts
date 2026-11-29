// Owners and admins manage a page; members post to it. Better Auth's
// organization roles, read back from its tables.
export type PageRole = "owner" | "admin" | "member";

// Better Auth stores several roles comma-separated; the strongest wins.
function parse(role: string | null): PageRole {
  const roles = (role ?? "member").split(",").map((r) => r.trim());
  if (roles.includes("owner")) return "owner";
  if (roles.includes("admin")) return "admin";
  return "member";
}

export const PageRole = { parse } as const;
