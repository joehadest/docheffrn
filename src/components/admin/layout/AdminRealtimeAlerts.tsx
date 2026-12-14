'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence } from 'framer-motion';
import { useAdminData } from '@/contexts/AdminDataContext';
import { NewOrderAlertBanner } from '../ui';

interface AdminSoundContextValue {
  soundEnabled: boolean;
  audioReady: boolean;
  toggleSound: () => void;
  playNotificationSound: () => Promise<void>;
}

const SoundContext = createContext<AdminSoundContextValue | null>(null);

export function useAdminSound() {
  const ctx = useContext(SoundContext);
  if (!ctx) throw new Error('useAdminSound precisa de AdminRealtimeAlerts.');
  return ctx;
}

export function AdminRealtimeAlerts({
  onOpenOrders,
  children,
}: {
  onOpenOrders: () => void;
  children: React.ReactNode;
}) {
  const { latestAlert, dismissAlert } = useAdminData();
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [audioReady, setAudioReady] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const userInteractedRef = useRef(false);
  const loopRef = useRef<number | null>(null);
  const loopCountRef = useRef(0);
  const lastPlayedKeyRef = useRef<string | null>(null);

  const playNotificationSound = useCallback(async () => {
    if (!soundEnabled) return;
    if (audioRef.current) {
      try {
        audioRef.current.currentTime = 0;
        await audioRef.current.play();
        setAudioReady(true);
        return;
      } catch {
        /* Fallback to fresh Audio element below. */
      }
    }
    try {
      const alt = new Audio('/sound/bell-notification-337658.mp3');
      alt.volume = audioRef.current?.volume ?? 1;
      await alt.play();
      setAudioReady(true);
    } catch {
      /* Autoplay blocked until user interaction. */
    }
  }, [soundEnabled]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('ordersSoundEnabled');
      if (saved !== null) setSoundEnabled(saved === 'true');
    } catch {
      /* Ignore storage access restrictions. */
    }

    const unlockAudio = () => {
      userInteractedRef.current = true;
      if (audioRef.current) {
        audioRef.current
          .play()
          .then(() => {
            if (!audioRef.current) return;
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
            setAudioReady(true);
          })
          .catch(() => {
            /* Browser may still require explicit playback click. */
          });
      }
    };

    window.addEventListener('click', unlockAudio, { once: true });
    window.addEventListener('keydown', unlockAudio, { once: true });
    return () => {
      window.removeEventListener('click', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  // Play sound immediately when a new alert arrives and repeat while unread (up to 6x every 8s)
  useEffect(() => {
    if (loopRef.current !== null) {
      window.clearInterval(loopRef.current);
      loopRef.current = null;
    }

    if (!latestAlert || !soundEnabled) return;

    if (lastPlayedKeyRef.current !== latestAlert.key) {
      lastPlayedKeyRef.current = latestAlert.key;
      if (userInteractedRef.current) {
        void playNotificationSound();
      }
    }

    if (latestAlert.kind === 'new-order') {
      loopCountRef.current = 0;
      loopRef.current = window.setInterval(() => {
        if (loopCountRef.current >= 6) {
          if (loopRef.current !== null) window.clearInterval(loopRef.current);
          loopRef.current = null;
          return;
        }
        loopCountRef.current += 1;
        void playNotificationSound();
      }, 8_000);
    }

    return () => {
      if (loopRef.current !== null) {
        window.clearInterval(loopRef.current);
        loopRef.current = null;
      }
    };
  }, [latestAlert, soundEnabled, playNotificationSound]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('ordersSoundEnabled', String(next));
      } catch {
        /* Ignore storage error. */
      }
      return next;
    });
  }, []);

  const value = useMemo<AdminSoundContextValue>(
    () => ({ soundEnabled, audioReady, toggleSound, playNotificationSound }),
    [soundEnabled, audioReady, toggleSound, playNotificationSound]
  );

  return (
    <SoundContext.Provider value={value}>
      <audio
        ref={audioRef}
        src="/sound/bell-notification-337658.mp3"
        preload="auto"
        className="hidden"
      />
      {children}
      <AnimatePresence>
        {latestAlert && (
          <NewOrderAlertBanner
            key={latestAlert.key}
            title={latestAlert.title}
            message={latestAlert.message}
            onOpenOrders={() => {
              dismissAlert();
              onOpenOrders();
            }}
            onDismiss={dismissAlert}
          />
        )}
      </AnimatePresence>
    </SoundContext.Provider>
  );
}
