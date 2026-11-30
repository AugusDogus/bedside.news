// Makes text that people typed (page titles, names, post titles) safe to put
// in an email subject, header or a one-line spot in the body. Line breaks and
// other control characters are replaced, so a value can't add header lines or
// fake paragraphs.

// Longest account name kept. Names appear in invitation emails.
export const USER_NAME_MAX = 60;

// C0 and C1 control characters, DEL, and the Unicode line and paragraph
// separators.
const CONTROL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g;

function line(value: string): string {
  return value.replace(CONTROL, " ").replace(/\s+/g, " ").trim();
}

// An account name as stored: one clean line, at most USER_NAME_MAX
// characters. Counts code points, so an emoji isn't cut in half.
function userName(value: string): string {
  return Array.from(line(value)).slice(0, USER_NAME_MAX).join("").trim();
}

export const EmailText = { line, userName } as const;
