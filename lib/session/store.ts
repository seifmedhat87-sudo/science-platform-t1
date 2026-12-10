"use client";

import * as React from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Role = "student" | "teacher" | "admin";

export interface DemoSession {
  userId: string;
  fullName: string;
  role: Role;
  classId?: string;
  signedInAt: string;
}

interface SessionState {
  session: DemoSession | null;
  signIn: (input: { fullName: string; role: Role; classId?: string }) => DemoSession;
  signOut: () => void;
}

/**
 * Local demo session.
 *
 * This is NOT authentication. It exists so the interface is explorable before
 * Supabase is provisioned. Once the project is connected, replace reads of this
 * store with `lib/supabase/server.ts` + middleware route protection.
 */
export const useSession = create<SessionState>()(
  persist(
    (set) => ({
      session: null,
      signIn: ({ fullName, role, classId }) => {
        const session: DemoSession = {
          userId: `demo-${role}-1`,
          fullName,
          role,
          classId,
          signedInAt: new Date().toISOString(),
        };
        set({ session });
        return session;
      },
      signOut: () => set({ session: null }),
    }),
    { name: "science-platform.demo-session", skipHydration: true },
  ),
);

/** True after the persisted session has been read from localStorage. */
export function useSessionReady(): boolean {
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => {
    let cancelled = false;
    void Promise.resolve(useSession.persist.rehydrate()).then(() => {
      if (!cancelled) setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  return ready;
}

export const roleHome: Record<Role, string> = {
  student: "/student",
  teacher: "/teacher",
  admin: "/admin",
};

export const roleLabel: Record<Role, string> = {
  student: "طالب",
  teacher: "معلّم",
  admin: "مسؤول",
};
