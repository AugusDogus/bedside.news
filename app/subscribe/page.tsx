import type { Metadata } from "next";
import Link from "next/link";
import { Wordmark } from "@/components/wordmark";
import { SubscribeForm } from "./subscribe-form";

export const metadata: Metadata = { title: "Text updates" };

export default function SubscribePage() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-6">
        <Link href="/">
          <Wordmark />
        </Link>
      </header>
      <div className="mx-auto w-full max-w-md px-6 pt-16 pb-24 md:pt-24">
        <h1 className="font-serif text-4xl leading-tight font-medium text-balance">
          Get a text when there&apos;s a new update
        </h1>
        <p className="mt-3 mb-8 text-ink-soft">
          We&apos;ll text you a short note with a link when there&apos;s
          important news.
        </p>
        <SubscribeForm />
      </div>
    </main>
  );
}
