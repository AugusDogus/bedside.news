// A page's title in its header, e.g. "John's Health Updates".
export function Wordmark({ title }: { title: string }) {
  return (
    <span className="font-serif text-[1.0625rem] leading-tight font-medium sm:text-xl">
      {title}
    </span>
  );
}
