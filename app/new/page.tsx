import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { Account } from "@/lib/account";
import { signInMethods } from "@/lib/auth";
import { NewPageFlow } from "./new-page-flow";

export const metadata: Metadata = { title: "Start a page" };

// Open to everyone: setting up a page needs no account until it's published.
export default function NewPage({ searchParams }: PageProps<"/new">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={<Header signedIn={false} />}>
        {Account.current().then((account) => (
          <Header signedIn={account !== null} />
        ))}
      </Suspense>
      <div className="mx-auto w-full max-w-6xl px-6 pt-8 pb-24 md:pt-14">
        {/* Who's signed in and ?publish are only known per request. */}
        <Suspense fallback={<div className="min-h-[32rem]" />}>
          {Promise.all([Account.current(), searchParams]).then(
            ([account, params]) => (
              <NewPageFlow
                signedIn={account !== null}
                publishOnLoad={params.publish === "1"}
                methods={signInMethods}
              />
            ),
          )}
        </Suspense>
      </div>
    </main>
  );
}

function Header({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
      <Brand />
      {signedIn && (
        <Link
          href="/pages"
          className="text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          Your pages
        </Link>
      )}
    </header>
  );
}
