import "server-only";
import { cookies } from "next/headers";
import { Access, type Role } from "@/lib/access";

export async function currentRole(): Promise<Role | null> {
  return Access.roleFromToken((await cookies()).get(Access.cookieName)?.value);
}
