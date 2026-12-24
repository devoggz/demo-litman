"use client";
import { useEffect, useState } from "react";

type InstallEvent = Event & { prompt: () => Promise<void> };

const KEY = "install-dismissed";

export default function PwaApp() {
  const [prompt, setPrompt] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});

    const installed = matchMedia("(display-mode: standalone)").matches;
    let dismissed = false;

    try {
      dismissed = localStorage.getItem(KEY) === "1";
    } catch {}
    if (installed || dismissed) return;

    // Safari on iPhone has no install event, so show the steps instead
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));

    const capture = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallEvent);
    };
    const done = () => setPrompt(null);

    window.addEventListener("beforeinstallprompt", capture);
    window.addEventListener("appinstalled", done);

    return () => {
      window.removeEventListener("beforeinstallprompt", capture);
      window.removeEventListener("appinstalled", done);
    };
  }, []);

  if (!prompt && !ios) return null;

  const close = () => {
    setPrompt(null);
    setIos(false);
    try {
      localStorage.setItem(KEY, "1");
    } catch {}
  };

  return (
    <aside
      aria-label="Install app"
      className="fixed inset-x-3 z-40 mx-auto flex max-w-sm items-center gap-3 rounded-xl border border-line bg-card p-3 text-sm text-ink shadow-lg"
      style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <p className="flex-1">
        {prompt
          ? "Install the Litman app for quicker shopping."
          : "To install: tap Share, then Add to Home Screen."}
      </p>
      {prompt && (
        <button
          className="rounded-lg bg-brand-neon px-3 py-2 font-semibold text-brand-black"
          type="button"
          onClick={async () => {
            await prompt.prompt();
            setPrompt(null);
          }}
        >
          Install
        </button>
      )}
      <button
        aria-label="Dismiss"
        className="px-2 py-2 text-lg"
        type="button"
        onClick={close}
      >
        ×
      </button>
    </aside>
  );
}
