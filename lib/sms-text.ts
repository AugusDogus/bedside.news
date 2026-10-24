// Wording of every text we send. These must match the sample messages in the
// Telnyx 10DLC campaign registration, so change both together.

export const SMS_BRAND = "John's Health Updates";
const SITE_URL = "https://bedside.news";

// Curly quotes (iPhone default) force UCS-2 encoding, which cuts an SMS
// segment from 160 to 70 characters. Straighten them to stay in GSM-7.
function straightenQuotes(text: string): string {
  return text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
}

export const SmsText = {
  confirmation: `${SMS_BRAND}: You'll get a text when a new update is posted. Msg freq varies. Msg&data rates may apply. Reply HELP for help, STOP to cancel.`,

  newUpdate(title: string): string {
    return straightenQuotes(
      `${SMS_BRAND}: New update: ${title.trim()}. Read it at ${SITE_URL} Reply STOP to opt out.`,
    );
  },
} as const;
