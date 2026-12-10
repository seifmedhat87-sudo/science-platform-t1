"use client";

import * as React from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { Answer } from "@/lib/content/types";

export interface StoredAttempt {
  id: string;
  examId: string;
  examTitle: string;
  studentId: string;
  startedAt: string;
  submittedAt: string;
  answers: Answer[];
  score: number;
  maxScore: number;
  percent: number;
}

interface AttemptState {
  attempts: Record<string, StoredAttempt>;
  save: (attempt: StoredAttempt) => void;
  clear: () => void;
}

/** Local attempt history until Supabase `attempts` is connected. */
export const useAttemptStore = create<AttemptState>()(
  persist(
    (set) => ({
      attempts: {},
      save: (attempt) => set((state) => ({ attempts: { ...state.attempts, [attempt.id]: attempt } })),
      clear: () => set({ attempts: {} }),
    }),
    { name: "science-platform.attempts", skipHydration: true },
  ),
);

export function useAttemptsHydrated(): boolean {
  const [hydrated, setHydrated] = React.useState(false);
  React.useEffect(() => {
    let cancelled = false;
    void Promise.resolve(useAttemptStore.persist.rehydrate()).then(() => {
      if (!cancelled) setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return hydrated;
}
