import { redirect } from "next/navigation";
import { Suspense } from "react";

// Email sign-up lives on the notifications page now, next to notifications on
// this device. This address stays for old links; confirmation links still use
// /[slug]/subscribe/confirm.
export default function SubscribePage({
  params,
}: PageProps<"/[slug]/subscribe">) {
  return (
    <Suspense fallback={null}>
      {params.then(({ slug }) => (
        <ToNotifications slug={slug} />
      ))}
    </Suspense>
  );
}

function ToNotifications({ slug }: { slug: string }): never {
  redirect(`/${encodeURIComponent(slug)}/notifications#email`);
}
