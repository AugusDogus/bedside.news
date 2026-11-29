import type { Metadata } from "next";
import { Suspense } from "react";
import { NotificationsSetup } from "@/components/notifications-setup";
import { PageHeader } from "@/components/page-header";
import { PageTheme } from "@/components/page-theme";
import { Device } from "@/lib/device";
import { PageRoute } from "@/lib/page-route";
import { Push } from "@/lib/push";
import { SiteUrl } from "@/lib/site-url";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage({
  params,
}: PageProps<"/[slug]/notifications">) {
  return (
    <main className="flex flex-1 flex-col">
      <Suspense fallback={null}>
        {params.then(({ slug }) => (
          <Notifications rawSlug={slug} />
        ))}
      </Suspense>
    </main>
  );
}

async function Notifications({ rawSlug }: { rawSlug: string }) {
  const { page } = await PageRoute.readable(rawSlug);
  const vapidPublicKey = Push.publicKey();
  return (
    <PageTheme color={page.color}>
      <PageHeader slug={page.slug} title={page.title} />
      {process.env.NODE_ENV === "development" && <DevPreviewBar />}
      <div className="mx-auto w-full max-w-3xl px-6 pt-12 pb-24 md:pt-20">
        <h1 className="mb-6 font-serif text-4xl leading-tight font-medium text-balance md:text-5xl">
          Get notified about new updates
        </h1>
        {vapidPublicKey === null ? (
          <p className="text-lg text-ink-soft">
            Notifications aren&apos;t set up on this site yet.
          </p>
        ) : (
          <NotificationsSetup
            slug={page.slug}
            page={{
              name: page.name,
              title: page.title,
              address: SiteUrl.display(`/${page.slug}`),
            }}
            vapidPublicKey={vapidPublicKey}
          />
        )}
      </div>
    </PageTheme>
  );
}

// Development only: switch which device's screen this page shows.
function DevPreviewBar() {
  const options = [
    ["This browser", ""],
    ...Device.previewDevices.map((d) => [d, d]),
  ];
  return (
    <nav className="mx-auto flex w-full max-w-3xl flex-wrap items-center gap-2 px-6 text-xs">
      <span className="font-semibold text-muted-foreground">Dev preview:</span>
      {options.map(([label, value]) => (
        // Plain links: the page reads ?preview on load.
        <a
          key={label}
          href={value ? `?preview=${value}` : "?"}
          className="rounded-full border px-2.5 py-1 hover:bg-surface"
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
