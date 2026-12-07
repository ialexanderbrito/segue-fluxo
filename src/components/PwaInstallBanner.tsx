import React, { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const DISMISSED_KEY = 'segue-fluxo-pwa-dismissed';

export const PwaInstallBanner: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  if (!deferredPrompt || dismissed) {
    return null;
  }

  const handleInstall = async () => {
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISSED_KEY, '1');
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div
      role="region"
      aria-label="Instalar aplicativo"
      className="fixed bottom-4 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/30 bg-[#002B80]/95 px-4 py-2.5 text-white shadow-xl backdrop-blur-md"
    >
      <img src="/favicon.svg" alt="" className="h-7 w-7 shrink-0" />
      <div className="text-xs sm:text-sm leading-tight">
        <p className="font-bold">Instalar Segue o Fluxo</p>
        <p className="text-white/75">Jogue em tela cheia direto da tela inicial</p>
      </div>
      <button
        type="button"
        onClick={handleInstall}
        className="rounded-xl bg-[#FF3B1D] px-3 py-1.5 text-xs font-extrabold text-white shadow transition hover:bg-[#e53217] active:scale-95"
      >
        Instalar
      </button>
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Dispensar aviso de instalação"
        className="rounded-lg px-1.5 py-1 text-white/70 transition hover:bg-white/10 hover:text-white"
      >
        ✕
      </button>
    </div>
  );
};
