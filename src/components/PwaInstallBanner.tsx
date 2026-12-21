import React, { useEffect, useState } from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import { Cancel01Icon } from '@hugeicons/core-free-icons';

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

  const isVisible = Boolean(deferredPrompt) && !dismissed;

  // Reserva espaço no rodapé da página para o banner não cobrir conteúdo/CTAs
  useEffect(() => {
    if (!isVisible) return;
    const root = document.documentElement;
    root.classList.add('has-pwa-banner');
    return () => root.classList.remove('has-pwa-banner');
  }, [isVisible]);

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
      className="animate-banner-rise fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md flex-col gap-2.5 rounded-2xl border border-white/30 bg-[#002B80]/95 p-3 text-white shadow-xl backdrop-blur-md sm:inset-x-auto sm:bottom-4 sm:left-1/2 sm:w-max sm:max-w-[min(38rem,calc(100vw-2rem))] sm:-translate-x-1/2 sm:flex-row sm:items-center sm:gap-3 sm:px-4 sm:py-2.5"
    >
      <div className="flex min-w-0 items-center gap-3 sm:flex-1">
        <img
          src="/favicon.svg"
          alt=""
          className="h-9 w-9 shrink-0 rounded-xl sm:h-7 sm:w-7"
        />
        <div className="min-w-0 flex-1 text-[13px] leading-snug sm:text-sm sm:leading-tight">
          <p className="text-pretty font-bold">Instalar Segue o Fluxo</p>
          <p className="text-balance text-white/75">
            Jogue em tela cheia direto da tela inicial
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:shrink-0">
        <button
          type="button"
          onClick={handleInstall}
          className="flex-1 rounded-xl bg-[#FF3B1D] px-4 py-2 text-sm font-extrabold text-white shadow transition hover:bg-[#e53217] active:scale-95 sm:flex-none sm:px-3 sm:py-1.5 sm:text-xs"
        >
          Instalar
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dispensar aviso de instalação"
          className="shrink-0 rounded-lg p-2 text-white/70 transition hover:bg-white/10 hover:text-white sm:p-1.5"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={2.4} />
        </button>
      </div>
    </div>
  );
};
