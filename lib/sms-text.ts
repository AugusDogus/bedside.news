// Wording of every text we send. These must match the sample messages in the
// Telnyx 10DLC campaign registration, so change both together.
//
// Every page texts from the same number, so each message names the product
// and the page it's about.

export const SMS_BRAND = "Bedside News";

// The page a text is about. `link` is its absolute address.
export type SmsPage = { title: string; link: string };

// Curly quotes (iPhone default) force UCS-2 encoding, which cuts an SMS
// segment from 160 to 70 characters. Straighten them to stay in GSM-7.
function straightenQuotes(text: string): string {
  return text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
}

export const SmsText = {
  confirmation(page: SmsPage): string {
    return straightenQuotes(
      `${SMS_BRAND}: You'll get a text when ${page.title} has a new update. Msg freq varies. Msg&data rates may apply. Reply HELP for help, STOP to cancel all texts.`,
    );
  },

  newUpdate(page: SmsPage, title: string): string {
    return straightenQuotes(
      `${SMS_BRAND}: New update on ${page.title}: ${title.trim()}. Read it at ${page.link} Reply STOP to opt out.`,
    );
  },
} as const;
