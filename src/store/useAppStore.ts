import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppSettings, LocaleCode, ThemeMode } from '@/types';

export interface ToastMessage {
  id: string;
  text: string;
  tone?: 'default' | 'ok' | 'warn';
}

interface AppState {
  theme: ThemeMode;
  locale: LocaleCode;
  settings: AppSettings;
  drawerOpen: boolean;
  searchOpen: boolean;
  settingsOpen: boolean;
  completedSteps: Record<string, boolean>;
  completedLessons: Record<string, boolean>;
  solvedChallenges: Record<string, boolean>;
  lastVisited: { slug: string; step: number } | null;
  pendingPlaygroundSql: string | null;
  toasts: ToastMessage[];

  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLocale: (locale: LocaleCode) => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  setDrawerOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  markStepVisited: (slug: string, stepNumber: number, totalSteps: number) => void;
  markChallengeSolved: (challengeId: string) => void;
  setPendingPlaygroundSql: (sql: string | null) => void;
  resetProgress: () => void;
  pushToast: (text: string, tone?: 'default' | 'ok' | 'warn') => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  density: 'comfortable',
  showExecutionOrder: true,
  cameraFollow: true,
  reducedMotion: false,
  pinSidebar: false,
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      locale: 'en',
      settings: DEFAULT_SETTINGS,
      drawerOpen: false,
      searchOpen: false,
      settingsOpen: false,
      completedSteps: {},
      completedLessons: {},
      solvedChallenges: {},
      lastVisited: null,
      pendingPlaygroundSql: null,
      toasts: [],

      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === 'light' ? 'dark' : 'light' })),
      setLocale: (locale) => set({ locale }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      setDrawerOpen: (drawerOpen) => set({ drawerOpen }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      setSettingsOpen: (settingsOpen) => set({ settingsOpen }),

      markStepVisited: (slug, stepNumber, totalSteps) =>
        set((s) => {
          const stepKey = `${slug}:${stepNumber}`;
          const nextSteps = { ...s.completedSteps, [stepKey]: true };
          const allDone = Array.from({ length: totalSteps }, (_, idx) => `${slug}:${idx + 1}`).every(
            (k) => nextSteps[k],
          );
          const nextLessons =
            allDone || stepNumber === totalSteps
              ? { ...s.completedLessons, [slug]: true }
              : s.completedLessons;
          return {
            completedSteps: nextSteps,
            completedLessons: nextLessons,
            lastVisited: { slug, step: stepNumber },
          };
        }),

      markChallengeSolved: (challengeId) =>
        set((s) => ({
          solvedChallenges: { ...s.solvedChallenges, [challengeId]: true },
        })),

      setPendingPlaygroundSql: (pendingPlaygroundSql) => set({ pendingPlaygroundSql }),

      resetProgress: () =>
        set({
          completedSteps: {},
          completedLessons: {},
          solvedChallenges: {},
          lastVisited: null,
        }),

      pushToast: (text, tone = 'default') => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        set((s) => ({ toasts: [...s.toasts.slice(-3), { id, text, tone }] }));
        window.setTimeout(() => {
          set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
        }, 3400);
      },

      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: 'structured-queries-state-v1',
      partialize: (s) => ({
        theme: s.theme,
        locale: s.locale,
        settings: s.settings,
        completedSteps: s.completedSteps,
        completedLessons: s.completedLessons,
        solvedChallenges: s.solvedChallenges,
        lastVisited: s.lastVisited,
      }),
    },
  ),
);
