// Post bodies are plain text, except for Markdown-style links:
// "[storming](https://www.brainline.org/dchub/storming)" renders as a link.
// Only http(s) URLs become links; anything else is left as written.
export type PostBodySegment =
  | { kind: "text"; text: string }
  | { kind: "link"; text: string; href: string };

const LINK = /\[([^\]\n]+)\]\(([^)\s]+)\)/g;

function safeHref(raw: string): string | null {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function parse(body: string): PostBodySegment[] {
  const segments: PostBodySegment[] = [];
  let text = "";
  let last = 0;
  for (const match of body.matchAll(LINK)) {
    const href = safeHref(match[2]);
    if (href === null) continue;
    text += body.slice(last, match.index);
    if (text) segments.push({ kind: "text", text });
    text = "";
    segments.push({ kind: "link", text: match[1], href });
    last = match.index + match[0].length;
  }
  text += body.slice(last);
  if (text) segments.push({ kind: "text", text });
  return segments;
}

export const PostBody = { parse } as const;
