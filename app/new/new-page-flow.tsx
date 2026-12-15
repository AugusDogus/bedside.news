"use client";

import { ArrowLeft } from "lucide-react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type FormEvent,
  type ReactNode,
} from "react";
import { ColorPicker } from "@/components/color-picker";
import { PageDraftStore } from "@/components/page-draft-store";
import { PagePreview, type PreviewUpdate } from "@/components/page-preview";
import {
  TimeZoneSelect,
  useDeviceTimeZone,
} from "@/components/time-zone-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { SignInMethods } from "@/lib/auth";
import { PageColor } from "@/lib/page-color";
import {
  PageDraft,
  type PageDraftError,
  type PageDraftField,
  type PageDraftStep,
} from "@/lib/page-draft";
import { PAGE_LIMITS, PageInput } from "@/lib/page-input";
import { POST_LIMITS } from "@/lib/post-limits";
import { LoginForm } from "../login/login-form";
import { SignupForm } from "../signup/signup-form";
import { previewAddress, publishPage, type PublishState } from "./actions";

// Where Google and emailed sign-in links bring people back to: this page,
// which publishes the draft as soon as it loads signed in.
const PUBLISH_RETURN_PATH = "/new?publish=1";

const STEP_NAMES: Record<PageDraftStep, string> = {
  who: "Who it's for",
  access: "Password",
  color: "Color",
  update: "First update",
  publish: "Publish",
};

function readDraft(stored: string | null): PageDraft | null {
  if (stored === null) return null;
  try {
    return PageDraft.parse(JSON.parse(stored));
  } catch {
    return null;
  }
}

// Setting up a page, one question at a time. Works signed out: the draft
// stays in this browser (components/page-draft-store.ts) and only becomes a
// page on the last step, which asks for an account if there isn't one.
export function NewPageFlow({
  signedIn,
  publishOnLoad,
  methods,
}: {
  signedIn: boolean;
  // Back from Google or an emailed sign-in link: publish right away.
  publishOnLoad: boolean;
  methods: SignInMethods;
}) {
  const stored = useSyncExternalStore(
    PageDraftStore.subscribe,
    PageDraftStore.read,
    () => undefined,
  );
  // The draft lives in the browser, so the server renders a quiet placeholder.
  if (stored === undefined) return <div className="min-h-[32rem]" />;
  return (
    <Flow
      stored={readDraft(stored)}
      signedIn={signedIn}
      publishOnLoad={publishOnLoad}
      methods={methods}
    />
  );
}

function Flow({
  stored,
  signedIn,
  publishOnLoad,
  methods,
}: {
  stored: PageDraft | null;
  signedIn: boolean;
  publishOnLoad: boolean;
  methods: SignInMethods;
}) {
  const draft = stored ?? PageDraft.empty;
  const deviceZone = useDeviceTimeZone();
  const [error, setError] = useState<PageDraftError | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [publishState, setPublishState] = useState<PublishState>({
    status: "idle",
  });
  const [publishing, startPublishing] = useTransition();
  const autoPublished = useRef(false);

  const step = draft.step;
  const zone = draft.timeZone || deviceZone || "";

  function update(patch: Partial<PageDraft>) {
    PageDraftStore.write(JSON.stringify({ ...draft, ...patch }));
    if (error && Object.keys(patch).includes(error.field)) setError(null);
  }

  function goTo(next: PageDraftStep) {
    setError(null);
    update({ step: next });
    window.scrollTo({ top: 0 });
  }

  function onContinue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const current = { ...draft, timeZone: zone };
    const problem = PageDraft.stepError(step, current);
    if (problem) {
      setError(problem);
      return;
    }
    const next = PageDraft.steps[PageDraft.position(step)];
    if (next) {
      PageDraftStore.write(JSON.stringify({ ...current, step: next }));
      setError(null);
      window.scrollTo({ top: 0 });
    }
  }

  function publish() {
    startPublishing(async () => {
      // Succeeds by navigating to the new page's welcome screen.
      const result = await publishPage({ ...draft, timeZone: zone });
      setPublishState(result);
      if (result.status === "invalid") {
        update({ step: result.error.step });
        setError(result.error);
      }
    });
  }

  // The address the page would get, checked as the name is typed.
  useEffect(() => {
    const name = draft.name.trim();
    if (name === "") return;
    let current = true;
    const timer = setTimeout(async () => {
      const found = await previewAddress(name);
      if (current) setAddress(found);
    }, 350);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [draft.name]);

  useEffect(() => {
    if (!publishOnLoad || !signedIn || stored === null) return;
    if (autoPublished.current) return;
    autoPublished.current = true;
    publish();
    // Publishing once on arrival; `publish` reads the draft at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publishOnLoad, signedIn, stored]);

  const name = draft.name.trim();
  const color = PageColor.parse(draft.color) ?? PageColor.default;
  const shownAddress = name === "" ? null : address;
  const preview = (
    <PagePreview
      title={draft.title.trim() || PageInput.defaultTitle(name || "John")}
      name={name || "John"}
      address={shownAddress ?? "bedside.news/john"}
      color={color}
      updates={previewUpdates(draft)}
    />
  );

  const invalid = (field: PageDraftField) =>
    error?.field === field || undefined;

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-20">
      <div data-page-color={color} className="min-w-0 max-w-lg">
        <Progress step={step} />

        {publishOnLoad && stored === null && (
          <p
            role="status"
            className="mt-8 rounded-2xl bg-surface px-5 py-4 text-ink-soft"
          >
            There&apos;s no page being set up in this browser. If you started
            somewhere else, open the sign-in link in that browser. Or start
            again here.
          </p>
        )}

        {step === "who" && (
          <StepForm
            title="Who is this page for?"
            lead="Use the name family and friends call them. It goes in the page's headline and its address."
            onSubmit={onContinue}
            error={error}
          >
            <Field
              id="name"
              label="Their first name"
              hint={
                shownAddress ? (
                  <>
                    Their page will be at{" "}
                    <span className="font-medium text-foreground">
                      {shownAddress}
                    </span>
                  </>
                ) : (
                  "Their page's address comes from it, like bedside.news/john."
                )
              }
            >
              <Input
                id="name"
                value={draft.name}
                onChange={(event) => update({ name: event.target.value })}
                autoComplete="off"
                autoFocus
                aria-invalid={invalid("name")}
                aria-describedby="name-hint"
                className="h-11 bg-background text-base"
              />
            </Field>
            <Field
              id="title"
              label="Page title"
              hint="Shown at the top of the page and in link previews."
            >
              <Input
                id="title"
                value={
                  draft.title === "" && name !== ""
                    ? PageInput.defaultTitle(name)
                    : draft.title
                }
                placeholder="John's Health Updates"
                onChange={(event) => update({ title: event.target.value })}
                autoComplete="off"
                aria-invalid={invalid("title")}
                aria-describedby="title-hint"
                className="h-11 bg-background text-base"
              />
            </Field>
          </StepForm>
        )}

        {step === "access" && (
          <StepForm
            title="Who can read it?"
            lead="Readers never need an account or app. Add a password to share with the people you'd tell in person, or leave it blank so anyone with the link can read."
            onSubmit={onContinue}
            onBack={() => goTo("who")}
            error={error}
          >
            <Field
              id="viewerPassword"
              label="Password for readers"
              optional
              hint={`At least ${PAGE_LIMITS.viewerPasswordMin} characters. It isn't case sensitive. Don't reuse a password you use elsewhere.`}
            >
              <Input
                id="viewerPassword"
                value={draft.viewerPassword}
                onChange={(event) =>
                  update({ viewerPassword: event.target.value })
                }
                autoComplete="off"
                autoFocus
                aria-invalid={invalid("viewerPassword")}
                aria-describedby="viewerPassword-hint"
                className="h-11 bg-background text-base"
              />
            </Field>
            <Field
              id="timeZone"
              label="Time zone"
              hint="Update times show in this zone, so 2 PM means the same thing to everyone."
            >
              <TimeZoneSelect
                id="timeZone"
                name="timeZone"
                defaultValue={zone}
                invalid={error?.field === "timeZone"}
                onChange={(timeZone) => update({ timeZone })}
              />
            </Field>
          </StepForm>
        )}

        {step === "color" && (
          <StepForm
            title="Pick a color."
            lead="Pick one that feels like them. You can change it any time."
            onSubmit={onContinue}
            onBack={() => goTo("access")}
            error={error}
          >
            <ColorPicker
              value={color}
              onChange={(picked) => update({ color: picked })}
              invalid={error?.field === "color"}
            />
            <div className="mx-auto w-full max-w-[22rem] lg:hidden">
              {preview}
            </div>
          </StepForm>
        )}

        {step === "update" && (
          <StepForm
            title="Write the first update."
            lead="Optional. Say how they're doing now, or skip this and post when there's news."
            onSubmit={onContinue}
            onBack={() => goTo("color")}
            submitLabel={
              draft.updateTitle.trim() || draft.updateBody.trim()
                ? "Continue"
                : "Skip for now"
            }
            error={error}
          >
            <Field id="updateTitle" label="Title">
              <Input
                id="updateTitle"
                value={draft.updateTitle}
                onChange={(event) =>
                  update({ updateTitle: event.target.value })
                }
                placeholder="Out of surgery"
                maxLength={POST_LIMITS.title}
                autoComplete="off"
                aria-invalid={invalid("updateTitle")}
                className="h-11 bg-background text-base"
              />
            </Field>
            <Field id="updateBody" label="More detail" optional>
              <Textarea
                id="updateBody"
                value={draft.updateBody}
                onChange={(event) => update({ updateBody: event.target.value })}
                rows={6}
                maxLength={POST_LIMITS.body}
                aria-invalid={invalid("updateBody")}
                className="min-h-36 bg-background text-base"
              />
            </Field>
          </StepForm>
        )}

        {step === "publish" && (
          <section className="mt-8">
            <h1 className="font-serif text-4xl leading-tight font-medium text-balance md:text-5xl">
              Ready to publish.
            </h1>
            <p className="mt-4 text-lg text-ink-soft">
              Check the details. You can change any of them later in the
              page&apos;s settings.
            </p>

            <dl className="mt-8 divide-y divide-border border-y border-border">
              <Summary
                term="Address"
                onEdit={() => goTo("who")}
                detail={shownAddress ?? "None yet"}
              />
              <Summary
                term="Password"
                onEdit={() => goTo("access")}
                detail={
                  draft.viewerPassword.trim() ||
                  "None, anyone with the link can read"
                }
              />
              <Summary
                term="Time zone"
                onEdit={() => goTo("access")}
                detail={zone.replaceAll("_", " ")}
              />
              <Summary
                term="Color"
                onEdit={() => goTo("color")}
                detail={PageColor.spec(color).label}
              />
              <Summary
                term="First update"
                onEdit={() => goTo("update")}
                detail={draft.updateTitle.trim() || "None, post one later"}
              />
            </dl>

            <div className="mx-auto mt-10 w-full max-w-[22rem] lg:hidden">
              {preview}
            </div>

            <PublishPanel
              signedIn={signedIn}
              methods={methods}
              publishing={publishing}
              state={publishState}
              onPublish={publish}
              onBack={() => goTo("update")}
            />
          </section>
        )}
      </div>

      <aside className="hidden min-w-0 lg:block">
        <div className="sticky top-10 flex flex-col gap-4">
          {preview}
          <p className="text-center text-sm text-muted-foreground">
            Nothing is published until the last step.
          </p>
        </div>
      </aside>
    </div>
  );
}

function previewUpdates(draft: PageDraft): PreviewUpdate[] {
  const title = draft.updateTitle.trim();
  const body = draft.updateBody.trim();
  if (title === "" && body === "") return [];
  return [{ time: "Just now", title: title || "Your first update", body }];
}

function Progress({ step }: { step: PageDraftStep }) {
  const position = PageDraft.position(step);
  const total = PageDraft.steps.length;
  return (
    <div>
      <p className="text-sm text-muted-foreground">
        Step {position} of {total}
        <span aria-hidden> · </span>
        {STEP_NAMES[step]}
      </p>
      <div
        aria-hidden
        className="mt-3 h-1 overflow-hidden rounded-full bg-surface"
      >
        <div
          className="h-full rounded-full bg-tint transition-[width] duration-300 ease-out"
          style={{ width: `${(position / total) * 100}%` }}
        />
      </div>
    </div>
  );
}

function StepForm({
  title,
  lead,
  onSubmit,
  onBack,
  submitLabel = "Continue",
  error,
  children,
}: {
  title: string;
  lead: string;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onBack?: () => void;
  submitLabel?: string;
  error: PageDraftError | null;
  children: ReactNode;
}) {
  return (
    <form onSubmit={onSubmit} noValidate className="mt-8">
      <h1 className="font-serif text-4xl leading-tight font-medium text-balance md:text-5xl">
        {title}
      </h1>
      <p className="mt-4 text-lg text-ink-soft">{lead}</p>
      <div className="mt-10 flex flex-col gap-7">{children}</div>
      {error && (
        <p role="alert" className="mt-6 text-sm text-destructive">
          {error.message}
        </p>
      )}
      <div className="mt-10 flex items-center gap-5">
        <Button type="submit" size="lg" className="h-11 rounded-full px-6">
          {submitLabel}
        </Button>
        {onBack && <BackButton onClick={onBack} />}
      </div>
    </form>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft className="size-4" />
      Back
    </button>
  );
}

function Field({
  id,
  label,
  hint,
  optional,
  children,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>
        {label}
        {optional && (
          <span className="font-normal text-muted-foreground">(optional)</span>
        )}
      </Label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
    </div>
  );
}

function Summary({
  term,
  detail,
  onEdit,
}: {
  term: string;
  detail: string;
  onEdit: () => void;
}) {
  return (
    <div className="flex items-baseline gap-4 py-3.5">
      <dt className="w-28 shrink-0 text-sm text-muted-foreground">{term}</dt>
      <dd className="min-w-0 flex-1 truncate">{detail}</dd>
      <button
        type="button"
        onClick={onEdit}
        className="text-sm text-tint-deep underline decoration-1 underline-offset-[0.2em] hover:text-foreground"
      >
        Change<span className="sr-only"> {term.toLowerCase()}</span>
      </button>
    </div>
  );
}

function PublishPanel({
  signedIn,
  methods,
  publishing,
  state,
  onPublish,
  onBack,
}: {
  signedIn: boolean;
  methods: SignInMethods;
  publishing: boolean;
  state: PublishState;
  onPublish: () => void;
  onBack: () => void;
}) {
  const [haveAccount, setHaveAccount] = useState(false);
  const needsAccount = !signedIn || state.status === "needs_account";
  const message =
    state.status === "failed"
      ? state.message
      : state.status === "needs_account" && signedIn
        ? "You've been signed out. Sign in again to publish the page."
        : null;

  if (publishing) {
    return (
      <p role="status" className="mt-10 text-lg text-ink-soft">
        Publishing the page…
      </p>
    );
  }

  if (!needsAccount) {
    return (
      <div className="mt-10">
        {message && (
          <p role="alert" className="mb-5 text-sm text-destructive">
            {message}
          </p>
        )}
        <div className="flex items-center gap-5">
          <Button
            type="button"
            size="lg"
            className="h-11 rounded-full px-6"
            onClick={onPublish}
          >
            Publish page
          </Button>
          <BackButton onClick={onBack} />
        </div>
      </div>
    );
  }

  return (
    <section className="mt-12 border-t border-border pt-10">
      <h2 className="font-serif text-3xl leading-tight font-medium">
        {haveAccount ? "Sign in to publish" : "Create an account to publish"}
      </h2>
      <p className="mt-3 mb-8 text-ink-soft">
        Your account is how you post updates and invite family to help. Readers
        never need one.
      </p>
      {message && (
        <p role="alert" className="mb-5 text-sm text-destructive">
          {message}
        </p>
      )}
      {haveAccount ? (
        <LoginForm
          methods={methods}
          next={PUBLISH_RETURN_PATH}
          onSignedIn={onPublish}
          onSwitch={() => setHaveAccount(false)}
        />
      ) : (
        <SignupForm
          methods={methods}
          next={PUBLISH_RETURN_PATH}
          onSignedIn={onPublish}
          onSwitch={() => setHaveAccount(true)}
        />
      )}
      <div className="mt-8">
        <BackButton onClick={onBack} />
      </div>
    </section>
  );
}
