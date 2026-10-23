// Max lengths for post fields. Shared by the server parser and the form's maxLength.
export const POST_LIMITS = {
  author: 60,
  title: 140,
  body: 5000,
} as const;
