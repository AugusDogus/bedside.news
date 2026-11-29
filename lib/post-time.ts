// Formats post times in the page's time zone (a page setting), so the server
// render matches what every browser shows, wherever the reader is.

type Formats = {
  // "Oct 24, 2026 · 2:23 PM CDT"
  full: (date: Date) => string;
  // "Oct 24"
  short: (date: Date) => string;
};

const cache = new Map<string, Formats>();

function inZone(timeZone: string): Formats {
  const cached = cache.get(timeZone);
  if (cached) return cached;
  const day = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone,
  });
  const time = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone,
    timeZoneName: "short",
  });
  const short = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone,
  });
  const formats: Formats = {
    full: (date) => `${day.format(date)} · ${time.format(date)}`,
    short: (date) => short.format(date),
  };
  cache.set(timeZone, formats);
  return formats;
}

export const PostTime = { inZone } as const;
