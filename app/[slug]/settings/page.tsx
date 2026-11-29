import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { Account } from "@/lib/account";
import { PageRoute } from "@/lib/page-route";
import { Viewer } from "@/lib/viewer";
import { SettingsForm } from "./settings-form";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage({
  params,
}: PageProps<"/[slug]/settings">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        {params.then(({ slug }) => (
          <Settings rawSlug={slug} />
        ))}
      </Suspense>
    </main>
  );
}

async function Settings({ rawSlug }: { rawSlug: string }) {
  const page = await PageRoute.page(rawSlug);
  await Account.require(`/${page.slug}/settings`);
  const viewer = await Viewer.of(page);

  return (
    <>
      <PageHeader slug={page.slug} title={page.title} />
      <div className="mx-auto w-full max-w-md px-6 pt-12 pb-24 md:pt-20">
        <h1 className="mb-8 font-serif text-4xl leading-tight font-medium">
          Settings
        </h1>
        {Viewer.canManage(viewer) ? (
          <SettingsForm
            slug={page.slug}
            saved={{
              name: page.name,
              title: page.title,
              viewerPassword: page.viewerPassword,
              timeZone: page.timeZone,
            }}
          />
        ) : (
          <p className="text-lg text-ink-soft">
            Only the page&apos;s owners and admins can change its settings. Ask
            one of them if something needs updating.
          </p>
        )}
      </div>
    </>
  );
}
