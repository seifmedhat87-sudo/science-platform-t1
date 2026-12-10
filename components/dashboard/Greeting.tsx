"use client";

import { useSession } from "@/lib/session/store";

export function Greeting({ fallback = "بك" }: { fallback?: string }) {
  const session = useSession((state) => state.session);
  const name = session?.fullName?.split(" ")[0];
  return <span>{name ? `أهلًا ${name}` : `أهلًا ${fallback}`}</span>;
}

export default Greeting;
