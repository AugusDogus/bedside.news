import { EmailLink } from "@/lib/email-link";

// RFC 8058 one-click unsubscribe: mail apps POST here (with the body
// "List-Unsubscribe=One-Click") when someone presses their Unsubscribe
// button. The signed query string is the proof; no page password needed.
export async function POST(
  request: Request,
  { params }: RouteContext<"/api/pages/[slug]/unsubscribe">,
): Promise<Response> {
  const { slug } = await params;
  const query = new URL(request.url).searchParams;
  const result = await EmailLink.apply(
    "unsubscribe",
    slug,
    query.get("email"),
    query.get("token"),
  );
  if (result.status === "invalid_link") {
    return new Response("This unsubscribe link isn't valid.", { status: 400 });
  }
  return new Response("Unsubscribed.", { status: 200 });
}
