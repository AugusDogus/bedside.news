import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { Account } from "@/lib/account";
import { NewPageForm } from "./new-page-form";

export const metadata: Metadata = { title: "New page" };

export default function NewPage() {
  return (
    <AuthShell title="Start a page">
      <Suspense fallback={null}>
        <RequireAccount />
      </Suspense>
      <NewPageForm />
    </AuthShell>
  );
}

// Sends people who aren't signed in to sign in first.
async function RequireAccount() {
  await Account.require("/new");
  return null;
}
