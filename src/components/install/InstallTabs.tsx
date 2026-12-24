"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Share, Check, Download, MoreVertical, Plus, Smartphone, SquarePlus } from "lucide-react";
import { usePwa, type DevicePlatform } from "@/components/pwa/PwaProvider";

type InstallPlatform = "ios" | "android" | "desktop";

interface Step {
  title: string;
  copy: ReactNode;
  icon: ReactNode;
}

const TABS: Array<{ id: InstallPlatform; label: string; sub: string }> = [
  { id: "ios", label: "iPhone & iPad", sub: "Safari" },
  { id: "android", label: "Android", sub: "Chrome" },
  { id: "desktop", label: "Desktop", sub: "Chrome · Edge" },
];

const STEPS: Record<InstallPlatform, { steps: Step[]; tip: ReactNode }> = {
  ios: {
    steps: [
      {
        title: "Open KanaFlick in Safari",
        copy: (
          <>
            Safari is the browser that installs web apps on iPhone and iPad. Using Chrome or Firefox? Copy the link into
            Safari first.
          </>
        ),
        icon: <Smartphone className="size-5" aria-hidden />,
      },
      {
        title: "Tap the Share button",
        copy: (
          <>
            It&apos;s the square with an arrow pointing up, in Safari&apos;s toolbar. On iPad it may sit near the address
            bar.
          </>
        ),
        icon: <Share className="size-5" aria-hidden />,
      },
      {
        title: "Tap Add to Home Screen",
        copy: (
          <>
            Scroll down the share sheet and choose <strong className="font-bold text-ink">Add to Home Screen</strong>. If
            you don&apos;t see it, tap <em className="not-italic font-semibold">Edit Actions</em> first.
          </>
        ),
        icon: <SquarePlus className="size-5" aria-hidden />,
      },
      {
        title: "Tap Add",
        copy: (
          <>
            KanaFlick appears on your Home Screen with its own icon and opens full-screen — no browser bars, no app store.
          </>
        ),
        icon: <Plus className="size-5" aria-hidden />,
      },
    ],
    tip: (
      <>
        <strong className="font-bold text-ink">Good to know:</strong> installing works on iOS 16.4 and later. Open the installed app to set your best score. It may have a separate identity from Safari.
      </>
    ),
  },
  android: {
    steps: [
      {
        title: "Open KanaFlick in Chrome",
        copy: <>Chrome, Edge and Samsung Internet all support installing KanaFlick as an app.</>,
        icon: <Smartphone className="size-5" aria-hidden />,
      },
      {
        title: "Tap the ⋮ menu",
        copy: (
          <>
            You&apos;ll find it at the top-right of Chrome. Some phones also show an{" "}
            <strong className="font-bold text-ink">Install app</strong> icon in the address bar.
          </>
        ),
        icon: <MoreVertical className="size-5" aria-hidden />,
      },
      {
        title: "Choose Install app",
        copy: (
          <>
            Pick <strong className="font-bold text-ink">Install app</strong> (or{" "}
            <em className="not-italic font-semibold">Add to Home screen</em> on older browsers) for the full standalone
            experience.
          </>
        ),
        icon: <Download className="size-5" aria-hidden />,
      },
      {
        title: "Confirm with Install",
        copy: <>KanaFlick lands on your Home Screen and in your app drawer, ready for offline play.</>,
        icon: <Check className="size-5" aria-hidden />,
      },
    ],
    tip: (
      <>
        <strong className="font-bold text-ink">Don&apos;t see the option?</strong> Make sure you&apos;re on Chrome, wait a
        few seconds after the page loads, then try again. Installing over HTTPS (like kanaflick.com) is required.
      </>
    ),
  },
  desktop: {
    steps: [
      {
        title: "Open KanaFlick in Chrome or Edge",
        copy: <>Practice on Windows, macOS, Linux or ChromeOS. Scan the lobby QR code to compete on your phone.</>,
        icon: <Smartphone className="size-5" aria-hidden />,
      },
      {
        title: "Click the install icon in the address bar",
        copy: (
          <>
            Look for the monitor-with-a-down-arrow icon. Or open <strong className="font-bold text-ink">⋮ → Cast, save,
            and share → Install page as app</strong>.
          </>
        ),
        icon: <Download className="size-5" aria-hidden />,
      },
      {
        title: "Click Install",
        copy: (
          <>
            KanaFlick opens in its own window with a dock or taskbar icon. On Safari for macOS, use{" "}
            <strong className="font-bold text-ink">File → Add to Dock</strong> instead.
          </>
        ),
        icon: <Check className="size-5" aria-hidden />,
      },
    ],
    tip: (
      <>
        <strong className="font-bold text-ink">On a Chromebook:</strong> install it the same way from Chrome, then launch
        it from the Launcher with the rest of your apps.
      </>
    ),
  },
};

const PLATFORM_LABEL: Record<DevicePlatform, InstallPlatform> = {
  ios: "ios",
  android: "android",
  desktop: "desktop",
  other: "desktop",
};

/** Install button that uses the browser's native prompt when available. */
export function InstallNowButton({ className = "" }: { className?: string }) {
  const { ready, isStandalone, canInstall, install, platform } = usePwa();

  if (!ready) {
    return (
      <span className={`btn btn-outline opacity-60 ${className}`} aria-hidden>
        <Download className="size-4" />
        Checking this browser…
      </span>
    );
  }

  if (isStandalone) {
    return (
      <span className={`inline-flex items-center gap-2 rounded-full border-2 border-moss bg-moss px-5 py-3 font-display text-sm font-bold text-cream ${className}`}>
        <Check className="size-4" strokeWidth={3} aria-hidden />
        Already installed — you&apos;re in the app
      </span>
    );
  }

  if (canInstall) {
    return (
      <button
        type="button"
        className={`btn btn-primary btn-lg ${className}`}
        onClick={async () => {
          await install();
        }}
      >
        <Download className="size-5" aria-hidden />
        Install KanaFlick
      </button>
    );
  }

  return (
    <span className={`inline-flex items-center gap-2 rounded-full border border-ink/15 bg-cream/70 px-4 py-2.5 text-sm font-semibold text-muted ${className}`}>
      <Share className="size-4 text-flame" aria-hidden />
      {PLATFORM_LABEL[platform] === "ios"
        ? "Use Safari's Share menu"
        : PLATFORM_LABEL[platform] === "android"
          ? "Use Chrome's ⋮ menu"
          : "Use your browser's install option"}
    </span>
  );
}

export function InstallTabs({ initialPlatform, className = "" }: { initialPlatform?: InstallPlatform; className?: string }) {
  const { ready, platform } = usePwa();
  const [pickedTab, setPickedTab] = useState<InstallPlatform | null>(initialPlatform ?? null);
  // Until the visitor picks a tab, follow the detected device platform.
  const tab: InstallPlatform = pickedTab ?? (ready ? PLATFORM_LABEL[platform] : "ios");

  const select = (next: InstallPlatform) => setPickedTab(next);

  useEffect(() => {
    const followLink = () => {
      const match = TABS.find(({ id }) => location.hash === "#install-tab-" + id);
      if (match) setPickedTab(match.id);
    };
    followLink();
    window.addEventListener("hashchange", followLink);
    return () => window.removeEventListener("hashchange", followLink);
  }, []);

  const content = STEPS[tab];

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const nextIndex = (index + (event.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length;
    select(TABS[nextIndex].id);
    const nextButton = document.querySelector<HTMLButtonElement>(`[data-install-tab="${TABS[nextIndex].id}"]`);
    nextButton?.focus();
  };

  return (
    <div className={className}>
      <div role="tablist" aria-label="Choose your device" className="inline-flex w-full flex-wrap gap-1.5 rounded-[22px] border-2 border-ink bg-paper-deep/70 p-1.5 sm:w-auto">
        {TABS.map((item, index) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`install-tab-${item.id}`}
              data-install-tab={item.id}
              aria-selected={active}
              aria-controls={`install-panel-${item.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => select(item.id)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-2xl px-3.5 py-2.5 font-display text-sm font-bold transition sm:flex-none sm:px-5 ${
                active ? "border-2 border-ink bg-ink text-cream shadow-[2px_2px_0_0_#17203a]" : "border-2 border-transparent text-ink/65 hover:bg-cream hover:text-ink"
              }`}
            >
              {item.label}
              <span className={`hidden text-[0.65rem] font-semibold uppercase tracking-[0.12em] sm:inline ${active ? "text-gold" : "text-ink/40"}`}>
                {item.sub}
              </span>
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`install-panel-${tab}`}
        aria-labelledby={`install-tab-${tab}`}
        key={tab}
        className="animate-rise mt-5 rounded-[28px] border-2 border-ink bg-cream p-5 shadow-[6px_6px_0_0_#17203a] sm:p-7"
      >
        <ol className="grid gap-3.5 sm:grid-cols-2">
          {content.steps.map((step, index) => (
            <li
              key={step.title}
              className={`relative rounded-[20px] border border-ink/12 bg-paper p-4 pr-4 ${
                content.steps.length % 2 === 1 && index === content.steps.length - 1 ? "sm:col-span-2" : ""
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border-2 border-ink bg-gold text-ink shadow-[2px_2px_0_0_#17203a]">
                  {step.icon}
                </span>
                <span className="font-display text-[0.65rem] font-bold uppercase tracking-[0.18em] text-flame">
                  Step {index + 1}
                </span>
              </div>
              <h3 className="mt-3 font-display text-[1.12rem] font-extrabold leading-tight tracking-[-0.02em] text-ink">{step.title}</h3>
              <p className="mt-1.5 text-[0.9rem] leading-relaxed text-muted">{step.copy}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 rounded-2xl border border-ink/12 bg-gold/35 px-4 py-3 text-[0.9rem] leading-relaxed text-ink/80">{content.tip}</p>
      </div>
    </div>
  );
}
