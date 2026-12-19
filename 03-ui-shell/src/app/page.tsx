import { CrisisApp } from "@/components/crisis/crisis-app";

/**
 * Crisis Command — single visible route.
 * Klymb Hackathon Problem 3: Crisis Manager (dynamic Next.js edition).
 * Registration + per-user runs persist in the browser's IndexedDB.
 */
export default function Home() {
  return <CrisisApp />;
}
