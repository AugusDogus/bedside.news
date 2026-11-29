import type { Metadata } from "next";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { SignOutButton } from "@/components/sign-out-button";
import { Account } from "@/lib/account";

export const metadata: Metadata = { title: "Your pages" };

export default function PagesPage() {
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
        <Brand />
        <SignOutButton />
      </header>
      <div className="mx-auto w-full max-w-3xl px-6 pt-12 pb-24 md:pt-20">
        <h1 className="font-serif text-4xl leading-tight font-medium md:text-5xl">
          Your pages
        </h1>
        <Suspense fallback={null}>
          <SignedInAs />
        </Suspense>
      </div>
    </main>
  );
}

async function SignedInAs() {
  const account = await Account.require("/pages");
  return (
    <p className="mt-3 text-ink-soft">
      Signed in as {account.name} ({account.email}).
    </p>
  );
}
