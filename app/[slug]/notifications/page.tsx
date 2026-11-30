import type { Metadata } from "next";
import { Suspense } from "react";
import { NotificationsSetup } from "@/components/notifications-setup";
import { PageHeader } from "@/components/page-header";
import { PageTheme } from "@/components/page-theme";
import { Device } from "@/lib/device";
import { Email } from "@/lib/email";
import { PageRoute } from "@/lib/page-route";
import { Push } from "@/lib/push";
import { SiteUrl } from "@/lib/site-url";
import { SubscribeForm } from "../subscribe/subscribe-form";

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

// One place to choose how to hear about new updates: notifications on this
// device, email, or both. Each option shows only when the site has it set up.
async function Notifications({ rawSlug }: { rawSlug: string }) {
  const { page } = await PageRoute.readable(rawSlug);
  const vapidPublicKey = Push.publicKey();
  const email = Email.isEnabled();
  return (
    <PageTheme color={page.color}>
      <PageHeader slug={page.slug} title={page.title} />
      {process.env.NODE_ENV === "development" && <DevPreviewBar />}
      <div className="mx-auto w-full max-w-3xl px-6 pt-12 pb-24 md:pt-20">
        <h1 className="font-serif text-4xl leading-tight font-medium text-balance md:text-5xl">
          Get notified about new updates
        </h1>
        {vapidPublicKey === null && !email ? (
          <p className="mt-6 text-lg text-ink-soft">
            Notifications aren&apos;t set up on this site yet.
          </p>
        ) : (
          <p className="mt-4 text-lg text-ink-soft">
            Choose how you&apos;d like to hear about them. You can use both.
          </p>
        )}
        {vapidPublicKey !== null && (
          <section className="mt-12">
            <h2 className="mb-5 font-serif text-2xl font-medium">
              On this device
            </h2>
            <NotificationsSetup
              slug={page.slug}
              page={{
                name: page.name,
                title: page.title,
                address: SiteUrl.display(`/${page.slug}`),
              }}
              vapidPublicKey={vapidPublicKey}
            />
          </section>
        )}
        {email && (
          <section id="email" className="mt-14 max-w-md scroll-mt-8">
            <h2 className="font-serif text-2xl font-medium">By email</h2>
            <p className="mt-2 mb-6 text-ink-soft">
              A short note with a link whenever there&apos;s a new update.
            </p>
            <SubscribeForm slug={page.slug} />
          </section>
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
