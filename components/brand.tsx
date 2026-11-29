import Link from "next/link";

// The product's name, linking home. Pages for a person use <Wordmark> instead.
export function Brand() {
  return (
    <Link
      href="/"
      className="font-serif text-[1.0625rem] leading-tight font-medium sm:text-xl"
    >
      Bedside News
    </Link>
  );
}
