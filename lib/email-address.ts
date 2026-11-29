// An email address typed into a subscribe form, trimmed and lowercased so
// one person has one subscription per page. The check is deliberately loose:
// the confirmation email is what proves the address works.

export type EmailAddress = string & { readonly __brand: "EmailAddress" };

const MAX_LENGTH = 254;
const SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parse(raw: string): EmailAddress | null {
  const value = raw.trim().toLowerCase();
  if (value.length > MAX_LENGTH || !SHAPE.test(value)) return null;
  return value as EmailAddress;
}

export const EmailAddress = { parse } as const;
