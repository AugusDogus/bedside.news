import type { Metadata } from "next";
import Link from "next/link";
import { NotificationsSetup } from "@/components/notifications-setup";
import { Wordmark } from "@/components/wordmark";
import { Device } from "@/lib/device";
import { Push } from "@/lib/push";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  const vapidPublicKey = Push.publicKey();
  return (
    <main className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-6">
        <Link href="/">
          <Wordmark />
        </Link>
      </header>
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
          <NotificationsSetup vapidPublicKey={vapidPublicKey} />
        )}
      </div>
    </main>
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
