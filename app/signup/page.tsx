import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { signInMethods } from "@/lib/auth";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Create an account" };

export default function SignupPage() {
  return (
    <AuthShell title="Create an account">
      {/* Reads ?next=, which is only known at request time. */}
      <Suspense fallback={null}>
        <SignupForm methods={signInMethods} />
      </Suspense>
    </AuthShell>
  );
}
