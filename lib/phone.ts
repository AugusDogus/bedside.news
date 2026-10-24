// A US phone number in E.164 form, e.g. "+18505550123".
export type Phone = string & { readonly __brand: "Phone" };

// Accepts the ways people type US numbers: "(850) 555-0123", "850.555.0123",
// "+1 850 555 0123", "18505550123". Rejects anything that isn't a valid US number.
function parse(input: string): Phone | null {
  const digits = input.replace(/\D/g, "");
  const national =
    digits.length === 11 && digits.startsWith("1") ? digits.slice(1) : digits;
  // NANP: area code and exchange can't start with 0 or 1.
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(national)) return null;
  return `+1${national}` as Phone;
}

// "+18505550123" -> "(850) 555-0123"
function format(phone: Phone): string {
  const n = phone.slice(2);
  return `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}`;
}

export const Phone = { parse, format } as const;
