"use client";

import { useActionState, useState, useTransition } from "react";
import { CopyButton } from "@/components/copy-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BRAND } from "@/lib/brand";
import type { PageRole } from "@/lib/page-role";
import {
  cancelInvitation,
  invite,
  removeMember,
  type InviteState,
  type MemberActionResult,
} from "./member-actions";

export type MemberView = {
  id: string;
  name: string;
  email: string;
  role: PageRole;
  isYou: boolean;
};

export type InvitationView = {
  id: string;
  email: string;
  role: PageRole;
  link: string;
};

const ROLE_LABELS: Record<PageRole, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Can post",
};

const initialInvite: InviteState = { status: "idle" };

export function MembersSection({
  slug,
  members,
  invitations,
}: {
  slug: string;
  members: MemberView[];
  invitations: InvitationView[];
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const run = (action: () => Promise<MemberActionResult>) =>
    startTransition(async () => {
      setError(null);
      const result = await action();
      if (!result.ok) setError(result.message);
    });

  return (
    <div className="flex flex-col gap-10">
      <ul className="divide-y divide-border border-y border-border">
        {members.map((member) => (
          <li
            key={member.id}
            className="flex items-center justify-between gap-4 py-3"
          >
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-medium">
                {member.name}
                {member.isYou && (
                  <span className="font-normal text-muted-foreground">
                    {" "}
                    (you)
                  </span>
                )}
              </span>
              <span className="truncate text-sm text-muted-foreground">
                {member.email} · {ROLE_LABELS[member.role]}
              </span>
            </div>
            {!member.isYou && member.role !== "owner" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => run(() => removeMember(slug, member.id))}
              >
                Remove
              </Button>
            )}
          </li>
        ))}
        {invitations.map((invitation) => (
          <li
            key={invitation.id}
            className="flex items-center justify-between gap-4 py-3"
          >
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-medium">{invitation.email}</span>
              <span className="text-sm text-muted-foreground">
                Invited · {ROLE_LABELS[invitation.role]}
              </span>
            </div>
            <div className="flex shrink-0 gap-1">
              <CopyButton text={invitation.link} label="Copy link" />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={() => run(() => cancelInvitation(slug, invitation.id))}
              >
                Cancel
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="-mt-6 text-sm text-destructive">
          {error}
        </p>
      )}
      <InviteForm slug={slug} />
    </div>
  );
}

function InviteForm({ slug }: { slug: string }) {
  const [state, action, pending] = useActionState(
    invite.bind(null, slug),
    initialInvite,
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      <h3 className="font-serif text-xl font-medium">Invite someone to post</h3>
      <div className="flex flex-col gap-2">
        <Label htmlFor="invite-email">Their email</Label>
        <Input
          id="invite-email"
          name="email"
          type="email"
          required
          autoComplete="off"
          defaultValue={state.status === "error" ? state.email : undefined}
          key={state.status === "invited" ? state.link : "form"}
          aria-invalid={state.status === "error" || undefined}
          className="h-10 bg-background"
        />
      </div>
      <div className="flex items-center gap-3">
        <Checkbox id="invite-admin" name="admin" />
        <Label htmlFor="invite-admin" className="font-normal">
          Also let them change settings and invite people
        </Label>
      </div>
      {state.status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      {state.status === "invited" && (
        <div role="status" className="flex flex-col gap-2 text-sm">
          <p className="text-ink-soft">
            {invitedMessage(state.email, state.emailed)}
          </p>
          <div className="flex items-center gap-2">
            <code className="min-w-0 flex-1 truncate rounded-md bg-surface px-2 py-1.5">
              {state.link}
            </code>
            <CopyButton text={state.link} label="Copy" />
          </div>
        </div>
      )}
      <Button
        type="submit"
        size="lg"
        className="h-10 self-start rounded-full px-5"
        disabled={pending}
      >
        {pending ? "Inviting…" : "Invite"}
      </Button>
    </form>
  );
}

function invitedMessage(
  email: string,
  emailed: Extract<InviteState, { status: "invited" }>["emailed"],
): string {
  const sendIt = `Send ${email} this link yourself. They'll sign in with that email to accept:`;
  switch (emailed) {
    case "sent":
      return `We emailed an invitation to ${email}. You can also send them this link:`;
    case "not_configured":
      return `Send ${email} this link. They'll sign in with that email to accept:`;
    case "rate_limited":
      return `The invitation is saved, but you've sent as many invitation emails as you can today, so we didn't email it. ${sendIt}`;
    case "paused":
      return `The invitation is saved, but ${BRAND} has sent as many emails as it can this month, so we didn't email it. ${sendIt}`;
    case "failed":
      return `The invitation is saved, but its email couldn't be sent. ${sendIt}`;
  }
}
