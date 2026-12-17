import type { Metadata } from "next";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { PageTheme } from "@/components/page-theme";
import { Account } from "@/lib/account";
import { ApiKeys } from "@/lib/api-keys";
import { Members } from "@/lib/members";
import { PageRoute } from "@/lib/page-route";
import type { Page } from "@/lib/pages";
import { PostTime } from "@/lib/post-time";
import { SiteUrl } from "@/lib/site-url";
import { Viewer } from "@/lib/viewer";
import { ApiKeysSection } from "./api-keys-section";
import { DeletePageForm } from "./delete-page-form";
import { LeavePageButton } from "./leave-page-button";
import { MembersSection } from "./members-section";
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
    <PageTheme color={page.color}>
      <PageHeader slug={page.slug} title={page.title} />
      <div className="mx-auto w-full max-w-md px-6 pt-12 pb-24 md:pt-20">
        <h1 className="mb-8 font-serif text-4xl leading-tight font-medium">
          Settings
        </h1>
        {viewer.kind === "member" && Viewer.canManage(viewer) ? (
          <>
            <SettingsForm
              slug={page.slug}
              saved={{
                name: page.name,
                title: page.title,
                viewerPassword: page.viewerPassword,
                timeZone: page.timeZone,
                color: page.color,
              }}
            />
            <section className="mt-16">
              <h2 className="mb-6 font-serif text-2xl font-medium">
                People who can post
              </h2>
              <PeopleWhoPost page={page} accountId={viewer.accountId} />
            </section>
            <section className="mt-16">
              <h2 className="mb-6 font-serif text-2xl font-medium">API keys</h2>
              <PageApiKeys page={page} />
            </section>
            {viewer.role === "owner" && (
              <section className="mt-16">
                <h2 className="mb-6 font-serif text-2xl font-medium">
                  Delete this page
                </h2>
                <DeletePageForm slug={page.slug} />
              </section>
            )}
          </>
        ) : (
          <div className="flex flex-col gap-10">
            <p className="text-lg text-ink-soft">
              Only the page&apos;s owners and admins can change its settings.
              Ask one of them if something needs updating.
            </p>
            {viewer.kind === "member" && <LeavePageButton slug={page.slug} />}
          </div>
        )}
      </div>
    </PageTheme>
  );
}

async function PeopleWhoPost({
  page,
  accountId,
}: {
  page: Page;
  accountId: string;
}) {
  const [members, invitations] = await Promise.all([
    Members.list(page.id),
    Members.pendingInvitations(page.id),
  ]);
  return (
    <MembersSection
      slug={page.slug}
      members={members.map((member) => ({
        id: member.id,
        name: member.name,
        email: member.email,
        role: member.role,
        isYou: member.userId === accountId,
      }))}
      invitations={invitations.map((invitation) => ({
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        link: SiteUrl.absolute(`/invite/${invitation.id}`),
      }))}
    />
  );
}

async function PageApiKeys({ page }: { page: Page }) {
  const keys = await ApiKeys.list(page.id);
  const day = PostTime.inZone(page.timeZone).short;
  return (
    <ApiKeysSection
      slug={page.slug}
      urls={{
        posts: SiteUrl.absolute(`/api/pages/${page.slug}/posts`),
        mcp: SiteUrl.absolute("/api/mcp"),
        openApi: SiteUrl.absolute("/api/openapi.json"),
      }}
      keys={keys.map((key) => ({
        id: key.id,
        label: key.label,
        start: key.start,
        detail: [
          `Created ${day(key.createdAt)}`,
          key.lastUsedAt ? `Last used ${day(key.lastUsedAt)}` : "Never used",
        ].join(" · "),
      }))}
    />
  );
}
