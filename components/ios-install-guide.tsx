"use client";

import {
  ChevronLeft,
  Ellipsis,
  Hospital,
  Share,
  SquarePlus,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

// Animated walkthrough of adding the site to an iPhone Home Screen, drawn as a
// phone mockup in HTML/CSS. Each step shows a scene and where to tap.

type Scene = "browser" | "menu" | "sheet" | "confirm" | "home";
type Target = "more" | "share-legacy" | "share" | "add" | "confirm" | "icon";
type Step = { scene: Scene; tap: Target; title: string; detail?: string };

const STEPS_IOS_26: Step[] = [
  {
    scene: "browser",
    tap: "more",
    title: "Tap the ••• button",
    detail: "It's next to the address bar at the bottom of Safari.",
  },
  { scene: "menu", tap: "share", title: "Tap Share" },
  {
    scene: "sheet",
    tap: "add",
    title: "Scroll down and tap Add to Home Screen",
  },
  {
    scene: "confirm",
    tap: "confirm",
    title: "Keep “Open as Web App” on, then tap Add",
  },
  {
    scene: "home",
    tap: "icon",
    title: "Open John from your Home Screen",
    detail: "Enter the password once more, then turn on notifications.",
  },
];

const STEPS_LEGACY: Step[] = [
  {
    scene: "browser",
    tap: "share-legacy",
    title: "Tap the Share button",
    detail: "The square with an arrow, at the bottom of Safari.",
  },
  {
    scene: "sheet",
    tap: "add",
    title: "Scroll down and tap Add to Home Screen",
  },
  { scene: "confirm", tap: "confirm", title: "Tap Add" },
  {
    scene: "home",
    tap: "icon",
    title: "Open John from your Home Screen",
    detail: "Enter the password once more, then turn on notifications.",
  },
];

// Where the tap ring sits for each target, as % of the phone screen.
const TAP_POSITION: Record<Target, { left: string; top: string }> = {
  more: { left: "84%", top: "92.5%" },
  "share-legacy": { left: "50%", top: "93%" },
  share: { left: "62%", top: "68%" },
  add: { left: "50%", top: "83.5%" },
  confirm: { left: "89%", top: "10%" },
  icon: { left: "39%", top: "31%" },
};

const STEP_MS = 2800;

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function IosInstallGuide({ legacy = false }: { legacy?: boolean }) {
  const steps = legacy ? STEPS_LEGACY : STEPS_IOS_26;
  const [index, setIndex] = useState(0);
  const [autoplay, setAutoplay] = useState(true);
  const reducedMotion = usePrefersReducedMotion();
  const playing = autoplay && !reducedMotion;

  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(
      () => setIndex((i) => (i + 1) % steps.length),
      STEP_MS,
    );
    return () => clearTimeout(id);
  }, [playing, index, steps.length]);

  const step = steps[index];

  return (
    <div className="flex flex-col items-center gap-10 sm:flex-row sm:items-start sm:gap-12">
      <div className="flex flex-col items-center gap-4">
        <Phone scene={step.scene} legacy={legacy}>
          <span
            // Re-mount on each step so the tap animation replays.
            key={index}
            aria-hidden
            className="tap-ring pointer-events-none absolute z-30 size-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-sage-deep bg-sage/25"
            style={TAP_POSITION[step.tap]}
          />
        </Phone>
        {/* On phones the step list is below the fold, so caption the current step here. */}
        <p
          key={index}
          aria-live="polite"
          className="step-caption flex min-h-12 max-w-[260px] flex-col items-center text-center sm:hidden"
        >
          <span className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Step {index + 1} of {steps.length}
          </span>
          <span className="font-medium text-balance">{step.title}</span>
        </p>
      </div>

      <ol className="flex w-full max-w-sm flex-col gap-1">
        {steps.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              onClick={() => {
                setIndex(i);
                setAutoplay(false);
              }}
              aria-current={i === index ? "step" : undefined}
              className={cn(
                "flex w-full gap-4 rounded-xl px-4 py-3 text-left transition-colors duration-200",
                i === index ? "bg-surface" : "hover:bg-surface/60",
              )}
            >
              <span
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors duration-200",
                  i === index
                    ? "bg-primary text-primary-foreground"
                    : "bg-surface text-muted-foreground",
                )}
              >
                {i + 1}
              </span>
              <span className="flex flex-col gap-0.5 pt-0.5">
                <span
                  className={cn("font-medium", i !== index && "text-ink-soft")}
                >
                  {s.title}
                </span>
                {s.detail && (
                  <span className="text-sm text-muted-foreground">
                    {s.detail}
                  </span>
                )}
              </span>
            </button>
          </li>
        ))}
        {!playing && (
          <li className="px-4 pt-2">
            <button
              type="button"
              onClick={() => setAutoplay(true)}
              className="text-sm text-sage-deep/70 underline underline-offset-[0.2em] hover:text-sage-deep"
            >
              Play animation
            </button>
          </li>
        )}
      </ol>
    </div>
  );
}

// ---- Phone mockup ----------------------------------------------------------

function Phone({
  scene,
  legacy,
  children,
}: {
  scene: Scene;
  legacy: boolean;
  children: ReactNode;
}) {
  return (
    <div
      aria-hidden
      className="relative h-[460px] w-[224px] shrink-0 rounded-[2.6rem] bg-[#161816] p-[7px] shadow-[0_24px_48px_-24px_rgb(0_0_0/0.45)]"
    >
      <div className="relative h-full w-full overflow-hidden rounded-[2.15rem] bg-[#f7f7f4] text-[#161816] select-none">
        {/* Dynamic Island */}
        <div className="absolute top-2 left-1/2 z-40 h-[18px] w-[64px] -translate-x-1/2 rounded-full bg-black" />
        <WebPage dimmed={scene === "menu" || scene === "sheet"} />
        <SafariBar legacy={legacy} />
        <Layer show={scene === "menu"} from="scale">
          <ShareMenu />
        </Layer>
        <Layer show={scene === "sheet"} from="bottom">
          <ShareSheet />
        </Layer>
        <Layer show={scene === "confirm"} from="bottom">
          <ConfirmScreen legacy={legacy} />
        </Layer>
        <Layer show={scene === "home"} from="fade">
          <HomeScreen />
        </Layer>
        {children}
      </div>
    </div>
  );
}

function Layer({
  show,
  from,
  children,
}: {
  show: boolean;
  from: "bottom" | "scale" | "fade";
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "absolute inset-0 z-20 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-opacity",
        show ? "opacity-100" : "pointer-events-none opacity-0",
        !show &&
          from === "bottom" &&
          "translate-y-[12%] motion-reduce:translate-y-0",
        !show && from === "scale" && "scale-95 motion-reduce:scale-100",
      )}
      style={from === "scale" ? { transformOrigin: "84% 90%" } : undefined}
    >
      {children}
    </div>
  );
}

function WebPage({ dimmed }: { dimmed: boolean }) {
  return (
    <div className="absolute inset-0 px-4 pt-12">
      <p className="font-serif text-[10px] font-medium">
        John&apos;s Health Updates
      </p>
      <p className="mt-6 font-serif text-[26px] leading-[1.02] font-medium">
        How <span className="text-[#6f8f72]">John</span> is doing.
      </p>
      <div className="mt-7 space-y-2">
        <div className="h-1.5 w-16 rounded-full bg-[#d4d8cf]" />
        <div className="h-2.5 w-36 rounded-full bg-[#c9cec4]" />
        <div className="h-1.5 w-40 rounded-full bg-[#e2e5de]" />
        <div className="h-1.5 w-32 rounded-full bg-[#e2e5de]" />
      </div>
      <div className="mt-6 space-y-2">
        <div className="h-1.5 w-16 rounded-full bg-[#d4d8cf]" />
        <div className="h-2.5 w-28 rounded-full bg-[#c9cec4]" />
        <div className="h-1.5 w-40 rounded-full bg-[#e2e5de]" />
      </div>
      <div
        className={cn(
          "absolute inset-0 bg-black/0 transition-colors duration-300",
          dimmed && "bg-black/20",
        )}
      />
    </div>
  );
}

function SafariBar({ legacy }: { legacy: boolean }) {
  if (legacy) {
    return (
      <div className="absolute inset-x-0 bottom-0 z-10 border-t border-black/5 bg-[#f2f2f2]/95 px-3 pt-2 pb-5">
        <div className="mx-auto mb-2 flex h-7 items-center justify-center rounded-lg bg-white text-[10px] text-black/70">
          bedside.news
        </div>
        <div className="flex justify-between px-1 text-[#0a84ff]">
          <ChevronLeft className="size-4" />
          <ChevronLeft className="size-4 rotate-180 opacity-40" />
          <Share className="size-4" />
          <span className="size-4 rounded-[3px] border-[1.5px] border-current opacity-70" />
          <span className="size-4 rounded-[3px] border-[1.5px] border-current opacity-70" />
        </div>
      </div>
    );
  }
  return (
    <div className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-1.5 px-2.5 pb-5">
      <span className="flex size-8 items-center justify-center rounded-full bg-white/90 shadow-[0_2px_8px_rgb(0_0_0/0.12)]">
        <ChevronLeft className="size-4" />
      </span>
      <span className="flex h-8 flex-1 items-center justify-center rounded-full bg-white/90 text-[10px] text-black/70 shadow-[0_2px_8px_rgb(0_0_0/0.12)]">
        bedside.news
      </span>
      <span className="flex size-8 items-center justify-center rounded-full bg-white/90 shadow-[0_2px_8px_rgb(0_0_0/0.12)]">
        <Ellipsis className="size-4" />
      </span>
    </div>
  );
}

function ShareMenu() {
  return (
    <div className="absolute right-2.5 bottom-[60px] w-[150px] overflow-hidden rounded-2xl bg-white/95 text-[11px] shadow-[0_8px_24px_rgb(0_0_0/0.18)]">
      {["Copy", "Share", "Add to Bookmarks", "New Tab"].map((label) => (
        <div
          key={label}
          className={cn(
            "flex items-center justify-between border-b border-black/5 px-3 py-2 last:border-0",
            label === "Share" && "bg-black/[0.04] font-medium",
          )}
        >
          {label}
          {label === "Share" && <Share className="size-3" />}
        </div>
      ))}
    </div>
  );
}

function ShareSheet() {
  return (
    <div className="absolute inset-x-0 bottom-0 h-[62%] rounded-t-2xl bg-[#f2f2f7] px-3 pt-3 shadow-[0_-8px_24px_rgb(0_0_0/0.12)]">
      <div className="mx-auto mb-3 h-1 w-8 rounded-full bg-black/15" />
      <div className="mb-3 flex gap-2.5">
        {["#34c759", "#0a84ff", "#ff9f0a", "#8e8e93"].map((c) => (
          <span
            key={c}
            className="size-9 rounded-xl"
            style={{ background: c }}
          />
        ))}
      </div>
      <div className="overflow-hidden rounded-xl bg-white text-[11px]">
        {["Copy", "Add to Reading List", "Add Bookmark"].map((label) => (
          <div key={label} className="border-b border-black/5 px-3 py-2">
            {label}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between rounded-xl bg-white px-3 py-2.5 text-[11px] font-medium ring-2 ring-[#6f8f72]/50">
        Add to Home Screen
        <SquarePlus className="size-3.5" />
      </div>
    </div>
  );
}

function ConfirmScreen({ legacy }: { legacy: boolean }) {
  return (
    <div className="absolute inset-0 bg-[#f2f2f7] pt-9 text-[11px]">
      <div className="flex items-center justify-between px-3 pb-3">
        <span className="text-[#0a84ff]">Cancel</span>
        <span className="font-semibold">Add to Home Screen</span>
        <span className="font-semibold text-[#0a84ff]">Add</span>
      </div>
      <div className="mx-3 flex items-center gap-3 rounded-xl bg-white p-3">
        <AppIcon className="size-11 rounded-[11px]" />
        <div className="flex flex-col">
          <span className="font-medium">John</span>
          <span className="text-[9px] text-black/45">bedside.news</span>
        </div>
      </div>
      {!legacy && (
        <div className="mx-3 mt-3 flex items-center justify-between rounded-xl bg-white px-3 py-2.5">
          Open as Web App
          <span className="flex h-[18px] w-[30px] items-center justify-end rounded-full bg-[#34c759] px-0.5">
            <span className="size-[14px] rounded-full bg-white shadow" />
          </span>
        </div>
      )}
    </div>
  );
}

function HomeScreen() {
  return (
    <div className="absolute inset-0 bg-linear-to-b from-[#9cb89d] to-[#3d5841] px-5 pt-14">
      <div className="grid grid-cols-4 gap-x-3 gap-y-4">
        {Array.from({ length: 8 }, (_, i) =>
          i === 5 ? (
            <div key={i} className="flex flex-col items-center gap-1">
              <AppIcon className="size-10 rounded-[11px] ring-2 ring-white/70" />
              <span className="text-[8px] font-medium text-white">
                John
              </span>
            </div>
          ) : (
            <div key={i} className="flex flex-col items-center gap-1">
              <span className="size-10 rounded-[11px] bg-white/25" />
              <span className="h-1 w-6 rounded-full bg-white/30" />
            </div>
          ),
        )}
      </div>
    </div>
  );
}

function AppIcon({ className }: { className?: string }) {
  return (
    <span
      className={cn("flex items-center justify-center bg-[#3d5841]", className)}
    >
      <Hospital className="size-[58%] text-[#f7f7f4]" strokeWidth={2} />
    </span>
  );
}
