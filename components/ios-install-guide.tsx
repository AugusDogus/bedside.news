"use client";

import {
  Bookmark,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronUp,
  Copy,
  Ellipsis,
  FileSearch,
  Glasses,
  Hand,
  Plus,
  Share,
  SquarePlus,
  Star,
  X,
} from "lucide-react";
import {
  createContext,
  use,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { BedMark } from "@/lib/bed-mark";
import { cn } from "@/lib/utils";

// The page being installed, as the walkthrough shows it.
export type GuidePage = {
  name: string;
  title: string;
  // Shown in Safari's address bar, e.g. "bedside.news/john".
  address: string;
};

const GuidePageContext = createContext<GuidePage>({
  name: "",
  title: "",
  address: "",
});

// Animated walkthrough of adding the site to an iPhone Home Screen, drawn as a
// phone mockup in HTML/CSS. Each step shows a scene and where to tap.

type Scene = "browser" | "menu" | "sheet" | "sheet-more" | "confirm" | "home";
// Matches a data-tap attribute in the mockup; the tap ring is placed on it.
type Target =
  | "more"
  | "share-menu"
  | "share-legacy"
  | "view-more"
  | "add-26"
  | "add-legacy"
  | "confirm"
  | "icon";
type Step = { scene: Scene; tap: Target; title: string; detail?: string };

// Matches Safari on iOS 26, checked against the iOS 26.3 simulator.
const STEPS_IOS_26: Step[] = [
  {
    scene: "browser",
    tap: "more",
    title: "Tap the ••• button",
    detail: "It's next to the address bar at the bottom of Safari.",
  },
  { scene: "menu", tap: "share-menu", title: "Tap Share" },
  { scene: "sheet", tap: "view-more", title: "Tap View More" },
  { scene: "sheet-more", tap: "add-26", title: "Tap Add to Home Screen" },
  {
    scene: "confirm",
    tap: "confirm",
    title: "Keep “Open as Web App” on, then tap Add",
  },
  {
    scene: "home",
    tap: "icon",
    title: "Open {name} from your Home Screen",
    detail: "If it asks for the password, enter it once more. Then turn on notifications.",
  },
];

// Matches Safari on iOS 16.4 to 18, checked against the iOS 18.6 simulator.
const STEPS_LEGACY: Step[] = [
  {
    scene: "browser",
    tap: "share-legacy",
    title: "Tap the Share button",
    detail: "The square with an arrow, at the bottom of Safari.",
  },
  {
    scene: "sheet",
    tap: "add-legacy",
    title: "Scroll down and tap Add to Home Screen",
  },
  { scene: "confirm", tap: "confirm", title: "Tap Add" },
  {
    scene: "home",
    tap: "icon",
    title: "Open {name} from your Home Screen",
    detail: "If it asks for the password, enter it once more. Then turn on notifications.",
  },
];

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

export function IosInstallGuide({
  legacy = false,
  page,
}: {
  legacy?: boolean;
  page: GuidePage;
}) {
  return (
    <GuidePageContext value={page}>
      <Walkthrough legacy={legacy} />
    </GuidePageContext>
  );
}

function Walkthrough({ legacy }: { legacy: boolean }) {
  const page = use(GuidePageContext);
  const steps = (legacy ? STEPS_LEGACY : STEPS_IOS_26).map((step) => ({
    ...step,
    title: step.title.replace("{name}", page.name),
  }));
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
        <Phone
          scene={step.scene}
          tap={step.tap}
          legacy={legacy}
          // Re-mount the tap ring on each step so its animation replays.
          stepKey={index}
        />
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
              className="text-sm text-tint-deep/70 underline underline-offset-[0.2em] hover:text-tint-deep"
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

// Position of an element relative to the phone screen, ignoring CSS transforms
// (layers slide in with transforms, which would skew getBoundingClientRect).
function centerWithin(
  el: HTMLElement,
  screen: HTMLElement,
): { left: number; top: number } {
  let left = el.offsetWidth / 2;
  let top = el.offsetHeight / 2;
  let node: HTMLElement | null = el;
  while (node && node !== screen) {
    left += node.offsetLeft;
    top += node.offsetTop;
    const parent: Element | null = node.offsetParent;
    node = parent instanceof HTMLElement ? parent : null;
  }
  return { left, top };
}

function Phone({
  scene,
  tap,
  legacy,
  stepKey,
}: {
  scene: Scene;
  tap: Target;
  legacy: boolean;
  stepKey: number;
}) {
  const screenRef = useRef<HTMLDivElement>(null);
  const [ring, setRing] = useState<{ left: number; top: number } | null>(null);

  useLayoutEffect(() => {
    const screen = screenRef.current;
    const target = screen?.querySelector<HTMLElement>(`[data-tap="${tap}"]`);
    setRing(screen && target ? centerWithin(target, screen) : null);
  }, [tap, legacy]);

  return (
    <div
      aria-hidden
      className="relative h-[460px] w-[224px] shrink-0 rounded-[2.6rem] bg-[#1b1a18] p-[7px] shadow-[0_24px_48px_-24px_rgb(0_0_0/0.45)]"
    >
      <div
        ref={screenRef}
        className="relative h-full w-full overflow-hidden rounded-[2.15rem] bg-[#f8f7f4] text-[#1b1a18] select-none"
      >
        {/* Dynamic Island */}
        <div className="absolute top-2 left-1/2 z-40 h-[18px] w-[64px] -translate-x-1/2 rounded-full bg-black" />
        <WebPage dimmed={scene !== "browser"} />
        <SafariBar legacy={legacy} />
        <Layer show={scene === "menu"} from="scale">
          <SafariMenu />
        </Layer>
        <Layer show={scene === "sheet" || scene === "sheet-more"} from="bottom">
          {legacy ? (
            <ShareSheetLegacy />
          ) : (
            <ShareSheet26 expanded={scene === "sheet-more"} />
          )}
        </Layer>
        <Layer show={scene === "confirm"} from="bottom">
          <ConfirmScreen legacy={legacy} />
        </Layer>
        <Layer show={scene === "home"} from="fade">
          <HomeScreen />
        </Layer>
        {ring && (
          <span
            key={stepKey}
            className="tap-ring pointer-events-none absolute z-30 size-9 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-tint-deep bg-tint/25"
            style={{ left: ring.left, top: ring.top }}
          />
        )}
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
  const page = use(GuidePageContext);
  return (
    <div className="absolute inset-0 px-4 pt-12">
      <p className="font-serif text-[10px] font-medium">{page.title}</p>
      <p className="mt-6 font-serif text-[26px] leading-[1.02] font-medium">
        How <span className="text-tint-light">{page.name}</span> is doing.
      </p>
      <div className="mt-7 space-y-2">
        <div className="h-1.5 w-16 rounded-full bg-[#dedad2]" />
        <div className="h-2.5 w-36 rounded-full bg-[#d0ccc3]" />
        <div className="h-1.5 w-40 rounded-full bg-[#e8e5df]" />
        <div className="h-1.5 w-32 rounded-full bg-[#e8e5df]" />
      </div>
      <div className="mt-6 space-y-2">
        <div className="h-1.5 w-16 rounded-full bg-[#dedad2]" />
        <div className="h-2.5 w-28 rounded-full bg-[#d0ccc3]" />
        <div className="h-1.5 w-40 rounded-full bg-[#e8e5df]" />
      </div>
      <div
        className={cn(
          "absolute inset-0 bg-black/0 transition-colors duration-300",
          dimmed && "bg-black/15",
        )}
      />
    </div>
  );
}

const glass = "bg-white/90 shadow-[0_2px_8px_rgb(0_0_0/0.12)]";

function SafariBar({ legacy }: { legacy: boolean }) {
  const { address } = use(GuidePageContext);
  if (legacy) {
    return (
      <div className="absolute inset-x-0 bottom-0 z-10 border-t border-black/5 bg-[#f2f2f2]/95 px-3 pt-2 pb-5">
        <div className="mx-auto mb-2 flex h-7 items-center justify-center rounded-lg bg-white text-[10px] text-black/70">
          {address}
        </div>
        <div className="flex justify-between px-1 text-[#0a84ff]">
          <ChevronLeft className="size-4" />
          <ChevronLeft className="size-4 rotate-180 opacity-40" />
          <span data-tap="share-legacy">
            <Share className="size-4" />
          </span>
          <BookOpen className="size-4" />
          <Copy className="size-4" />
        </div>
      </div>
    );
  }
  return (
    <div className="absolute inset-x-0 bottom-0 z-10 flex items-center gap-1.5 px-2.5 pb-5">
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-full",
          glass,
        )}
      >
        <ChevronLeft className="size-4" />
      </span>
      <span
        className={cn(
          "flex h-8 flex-1 items-center justify-center rounded-full text-[10px] text-black/70",
          glass,
        )}
      >
        {address}
      </span>
      <span
        data-tap="more"
        className={cn(
          "flex size-8 items-center justify-center rounded-full",
          glass,
        )}
      >
        <Ellipsis className="size-4" />
      </span>
    </div>
  );
}

// iOS 26: the ••• button opens this menu, with Share first.
function SafariMenu() {
  const row = "flex items-center gap-2.5 px-3 py-[7px]";
  return (
    <div className="absolute right-2.5 bottom-[60px] w-[156px] overflow-hidden rounded-[18px] bg-white/95 text-[10.5px] shadow-[0_8px_24px_rgb(0_0_0/0.18)]">
      <div
        data-tap="share-menu"
        className={cn(row, "bg-black/[0.04] font-medium")}
      >
        <Share className="size-3" />
        Share
      </div>
      <div className={row}>
        <Bookmark className="size-3" />
        Add to Bookmarks
      </div>
      <div className={row}>
        <BookOpen className="size-3" />
        Add Bookmark to…
      </div>
      <div className="mx-3 border-t border-black/10" />
      <div className={row}>
        <Plus className="size-3" />
        New Tab
      </div>
      <div className={row}>
        <Hand className="size-3" />
        New Private Tab
      </div>
    </div>
  );
}

function SheetHeader() {
  const page = use(GuidePageContext);
  return (
    <>
      <div className="flex items-center gap-2 px-3 pt-3 pb-2.5">
        <span className="flex size-8 items-center justify-center overflow-hidden rounded-lg bg-[#f8f7f4] px-0.5 text-center font-serif text-[5px] leading-tight shadow-sm">
          {page.title}
        </span>
        <span className="flex flex-col">
          <span className="text-[10px] font-semibold">{page.title}</span>
          <span className="text-[8px] text-black/45">{page.address}</span>
        </span>
      </div>
      <div className="flex gap-3 border-t border-black/5 px-3 py-2.5">
        {["#ff3b5c", "#e5e5ea", "#e5e5ea"].map((c, i) => (
          <span
            key={i}
            className="size-8 rounded-lg"
            style={{ background: c }}
          />
        ))}
      </div>
    </>
  );
}

// iOS 26 share sheet: round action buttons; Add to Home Screen is behind View More.
function ShareSheet26({ expanded }: { expanded: boolean }) {
  const actions = [
    { icon: Copy, label: "Copy" },
    { icon: Bookmark, label: "Add to Bookmarks" },
    { icon: Glasses, label: "Reading List" },
  ];
  const listRow =
    "flex items-center gap-2.5 border-b border-black/5 px-3 py-[7px] last:border-0";
  return (
    <div
      className={cn(
        "absolute inset-x-1.5 bottom-1.5 overflow-hidden rounded-[26px] bg-[#f4f4f6] shadow-[0_-8px_24px_rgb(0_0_0/0.12)] transition-[height] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
        expanded ? "h-[86%]" : "h-[52%]",
      )}
    >
      <SheetHeader />
      <div className="flex justify-between border-t border-black/5 px-3 py-2.5">
        {actions.map(({ icon: Icon, label }) => (
          <span key={label} className="flex w-10 flex-col items-center gap-1">
            <span className="flex size-8 items-center justify-center rounded-full bg-black/[0.06]">
              <Icon className="size-3.5" />
            </span>
            <span className="text-center text-[7px] leading-tight">
              {label}
            </span>
          </span>
        ))}
        <span className="flex w-10 flex-col items-center gap-1">
          <span
            data-tap="view-more"
            className="flex size-8 items-center justify-center rounded-full bg-black/[0.06]"
          >
            {expanded ? (
              <ChevronUp className="size-3.5" />
            ) : (
              <ChevronDown className="size-3.5" />
            )}
          </span>
          <span className="text-[7px]">
            {expanded ? "View Less" : "View More"}
          </span>
        </span>
      </div>
      {expanded && (
        <div className="mx-2.5 overflow-hidden rounded-xl bg-white text-[10px]">
          <div className={listRow}>
            <BookOpen className="size-3" />
            Add Bookmark to…
          </div>
          <div className={listRow}>
            <Star className="size-3" />
            Add to Favorites
          </div>
          <div className={listRow}>
            <FileSearch className="size-3" />
            Find on Page
          </div>
          <div
            data-tap="add-26"
            className={cn(listRow, "bg-tint-light/12 font-medium")}
          >
            <SquarePlus className="size-3" />
            Add to Home Screen
          </div>
        </div>
      )}
    </div>
  );
}

// iOS 18 share sheet: a list with icons on the right; Add to Home Screen is
// below the fold until you scroll.
function ShareSheetLegacy() {
  const rows = [
    "Copy",
    "Add to Reading List",
    "Add Bookmark",
    "Add to Favorites",
    "Find on Page",
  ];
  return (
    <div className="absolute inset-x-0 bottom-0 h-[78%] overflow-hidden rounded-t-2xl bg-[#f2f2f7] shadow-[0_-8px_24px_rgb(0_0_0/0.12)]">
      <SheetHeader />
      <div className="mx-2.5 overflow-hidden rounded-xl bg-white text-[10px]">
        {rows.map((label) => (
          <div key={label} className="border-b border-black/5 px-3 py-[6px]">
            {label}
          </div>
        ))}
        <div
          data-tap="add-legacy"
          className="flex items-center justify-between bg-tint-light/12 px-3 py-[7px] font-medium"
        >
          Add to Home Screen
          <SquarePlus className="size-3" />
        </div>
      </div>
    </div>
  );
}

function ConfirmScreen({ legacy }: { legacy: boolean }) {
  const page = use(GuidePageContext);
  return (
    <div className="absolute inset-0 bg-[#f2f2f7] pt-9 text-[11px]">
      {legacy ? (
        <div className="flex items-center justify-between px-3 pb-3">
          <span className="text-[#0a84ff]">Cancel</span>
          <span className="font-semibold">Add to Home Screen</span>
          <span data-tap="confirm" className="font-semibold text-[#0a84ff]">
            Add
          </span>
        </div>
      ) : (
        <div className="flex items-center justify-between px-2.5 pb-3">
          <span className="flex size-7 items-center justify-center rounded-full bg-white shadow-sm">
            <X className="size-3.5" />
          </span>
          <span className="font-semibold">Add to Home Screen</span>
          <span
            data-tap="confirm"
            className="rounded-full bg-[#0a84ff] px-3 py-1.5 font-semibold text-white"
          >
            Add
          </span>
        </div>
      )}
      <div className="mx-3 flex items-center gap-3 rounded-xl bg-white p-3">
        <AppIcon className="size-11 rounded-[11px]" />
        <div className="flex flex-col">
          <span className="font-medium">{page.name}</span>
          <span className="text-[9px] text-black/45">{page.address}</span>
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
  const { name } = use(GuidePageContext);
  return (
    <div className="absolute inset-0 bg-linear-to-b from-tint-light to-tint-light-deep px-5 pt-14">
      <div className="grid grid-cols-4 gap-x-3 gap-y-4">
        {Array.from({ length: 8 }, (_, i) =>
          i === 5 ? (
            <div key={i} className="flex flex-col items-center gap-1">
              <span data-tap="icon">
                <AppIcon className="size-10 rounded-[11px] ring-2 ring-white/70" />
              </span>
              <span className="max-w-12 truncate text-[8px] font-medium text-white">
                {name}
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
      className={cn(
        "flex items-center justify-center bg-tint-light-deep",
        className,
      )}
    >
      <BedMark className="size-[90%]" />
    </span>
  );
}
