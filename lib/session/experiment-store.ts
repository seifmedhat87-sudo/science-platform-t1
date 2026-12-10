"use client";

import * as React from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { ExperimentAttempt } from "@/lib/experiments/types";

export interface ExperimentRecord {
  selectedToolIds: string[];
  stepOrder: string[];
  observation: string;
  attempts: ExperimentAttempt[];
  updatedAt: string;
}

interface ExperimentStoreState {
  records: Record<string, ExperimentRecord>;
  update: (experimentId: string, patch: Partial<Omit<ExperimentRecord, "updatedAt">>) => void;
  addAttempt: (experimentId: string, attempt: ExperimentAttempt) => void;
  reset: (experimentId: string) => void;
}

const emptyRecord: ExperimentRecord = {
  selectedToolIds: [],
  stepOrder: [],
  observation: "",
  attempts: [],
  updatedAt: new Date(0).toISOString(),
};

/**
 * Experiment progress, persisted locally so a student can close the tab and
 * come back. Once Supabase is connected this is replaced by the
 * `experiment_progress` table; the shape is deliberately identical.
 */
export const useExperimentStore = create<ExperimentStoreState>()(
  persist(
    (set) => ({
      records: {},
      update: (experimentId, patch) =>
        set((state) => {
          const current = state.records[experimentId] ?? emptyRecord;
          return {
            records: {
              ...state.records,
              [experimentId]: { ...current, ...patch, updatedAt: new Date().toISOString() },
            },
          };
        }),
      addAttempt: (experimentId, attempt) =>
        set((state) => {
          const current = state.records[experimentId] ?? emptyRecord;
          return {
            records: {
              ...state.records,
              [experimentId]: {
                ...current,
                attempts: [...current.attempts, attempt],
                updatedAt: new Date().toISOString(),
              },
            },
          };
        }),
      reset: (experimentId) =>
        set((state) => ({
          records: { ...state.records, [experimentId]: { ...emptyRecord, updatedAt: new Date().toISOString() } },
        })),
    }),
    { name: "science-platform.experiment-progress", skipHydration: true },
  ),
);

export function useExperimentHydrated(): boolean {
  const [hydrated, setHydrated] = React.useState(false);
  React.useEffect(() => {
    let cancelled = false;
    void Promise.resolve(useExperimentStore.persist.rehydrate()).then(() => {
      if (!cancelled) setHydrated(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return hydrated;
}

export function getExperimentRecord(experimentId: string): ExperimentRecord {
  return useExperimentStore.getState().records[experimentId] ?? emptyRecord;
}
