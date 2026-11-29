import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { signInMethods } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <AuthShell title="Sign in">
      {/* Reads ?next=, which is only known at request time. */}
      <Suspense fallback={null}>
        <LoginForm methods={signInMethods} />
      </Suspense>
    </AuthShell>
  );
}
