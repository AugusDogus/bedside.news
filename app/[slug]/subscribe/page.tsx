import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { PageRoute } from "@/lib/page-route";
import { SubscribeForm } from "./subscribe-form";

export const metadata: Metadata = { title: "Text updates" };

export default function SubscribePage({
  params,
}: PageProps<"/[slug]/subscribe">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        {params.then(({ slug }) => (
          <Subscribe rawSlug={slug} />
        ))}
      </Suspense>
    </main>
  );
}

async function Subscribe({ rawSlug }: { rawSlug: string }) {
  const { page } = await PageRoute.readable(rawSlug);
  return (
    <>
      <PageHeader slug={page.slug} title={page.title} />
      <div className="mx-auto w-full max-w-md px-6 pt-16 pb-24 md:pt-24">
        <h1 className="font-serif text-4xl leading-tight font-medium text-balance">
          Get a text when there&apos;s a new update
        </h1>
        <p className="mt-3 mb-8 text-ink-soft">
          We&apos;ll text you a short note with a link when there&apos;s
          important news.
        </p>
        <SubscribeForm slug={page.slug} pageTitle={page.title} />
      </div>
    </>
  );
}
