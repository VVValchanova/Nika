"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type InstallPrompt = Event & {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
};

const Installation = createContext<{ prompt?: InstallPrompt; installed: boolean; clear: () => void }>({
  installed: false,
  clear: () => {},
});

export function Pwa({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState<InstallPrompt>();
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const canInstall = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const didInstall = () => { setInstalled(true); setPrompt(undefined); };
    window.addEventListener("beforeinstallprompt", canInstall);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(error => console.warn("Service worker registration failed", error));
    }
    window.addEventListener("appinstalled", didInstall);
    if (matchMedia("(display-mode: standalone)").matches) didInstall();
    return () => {
      window.removeEventListener("beforeinstallprompt", canInstall);
      window.removeEventListener("appinstalled", didInstall);
    };
  }, []);

  return <Installation.Provider value={{ prompt, installed, clear: () => setPrompt(undefined) }}>
    {children}
  </Installation.Provider>;
}

export function InstallAction() {
  const { prompt, installed, clear } = useContext(Installation);
  if (installed) return <p role="status">Nika е инсталирана.</p>;
  if (!prompt) return null;
  return <button type="button" onClick={async () => {
    clear();
    await prompt.prompt().catch(error => console.warn("Install prompt failed", error));
  }}>Инсталирай Nika</button>;
}
