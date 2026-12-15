import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageTheme } from "@/components/page-theme";
import { Wordmark } from "@/components/wordmark";
import { Access } from "@/lib/access";
import { PageRoute } from "@/lib/page-route";
import { ReturnPath } from "@/lib/return-path";
import { EnterForm } from "./enter-form";

export const metadata: Metadata = { title: "Enter the password" };

export default function EnterPage({ params }: PageProps<"/[slug]/enter">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        {params.then(({ slug }) => (
          <Enter rawSlug={slug} />
        ))}
      </Suspense>
    </main>
  );
}

async function Enter({ rawSlug }: { rawSlug: string }) {
  const page = await PageRoute.page(rawSlug);
  if (Access.isOpen(page)) redirect(`/${page.slug}`);
  return (
    <PageTheme color={page.color}>
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-6">
        <Wordmark title={page.title} />
      </header>
      <div className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-sm">
          <h1 className="mb-8 font-serif text-4xl leading-tight font-medium text-balance">
            Updates on <span className="text-tint">{page.name}</span>
          </h1>
          <EnterForm slug={page.slug} title={page.title} />
          <p className="mt-10 text-sm text-muted-foreground">
            Help post updates?{" "}
            <Link
              href={ReturnPath.signInHref("/login", `/${page.slug}`)}
              className="text-foreground underline underline-offset-2"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </PageTheme>
  );
}
