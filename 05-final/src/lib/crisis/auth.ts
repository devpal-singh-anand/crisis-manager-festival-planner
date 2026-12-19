// Crisis Manager — local accounts (device-level, stored in IndexedDB)
// Passwords are salted + SHA-256 hashed. Never stored in plaintext.

import { STORE_USERS, STORE_RUNS, idbPut, idbGet, idbGetAll, getRunsForUser } from "./idb";
import type { User, CrisisRun } from "./types";

const SESSION_KEY = "crisis-manager-session";

async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function randomSalt(): string {
  const arr = new Uint8Array(16);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Usernames: 3-20 characters, start with a letter, then only letters, digits or underscore. */
export const USERNAME_RE = /^[A-Za-z][A-Za-z0-9_]{2,19}$/;
export const USERNAME_RULE = "Username must be 3-20 characters, start with a letter, and use only letters, numbers and underscores.";

/** Applied on registration only, so accounts made under the older, looser rule can still log in. */
export function validateUsername(name: string): string | null {
  if (!name) return "Enter a username.";
  if (!USERNAME_RE.test(name)) return USERNAME_RULE;
  return null;
}

export const PASSWORD_MIN = 8;

/** Passwords may contain any characters (symbols, spaces, unicode). Only a minimum length applies. */
export function validatePassword(pw: string): string | null {
  if (!pw) return "Enter a password.";
  if (pw.length < PASSWORD_MIN) return `Password must be at least ${PASSWORD_MIN} characters.`;
  if (pw.length > 256) return "Password is too long (256 characters max).";
  return null;
}

export async function findUserByUsername(username: string): Promise<User | undefined> {
  const all = await idbGetAll<User>(STORE_USERS);
  return all.find((u) => u.username.toLowerCase() === username.toLowerCase());
}

export async function register(username: string, password: string): Promise<User> {
  const nameErr = validateUsername(username);
  if (nameErr) throw new Error(nameErr);
  const pwErr = validatePassword(password);
  if (pwErr) throw new Error(pwErr);
  if (await findUserByUsername(username)) {
    throw new Error("That username is already taken on this device (usernames are not case-sensitive).");
  }
  const salt = randomSalt();
  const user: User = {
    id: crypto.randomUUID(),
    username,
    salt,
    passHash: await sha256(salt + "::" + password),
    createdAt: new Date().toISOString(),
  };
  await idbPut(STORE_USERS, user);
  localStorage.setItem(SESSION_KEY, user.id);
  return user;
}

export async function login(username: string, password: string): Promise<User> {
  const user = await findUserByUsername(username);
  if (!user) throw new Error("No account with that username on this device. Register first.");
  const hash = await sha256(user.salt + "::" + password);
  if (hash !== user.passHash) throw new Error("Wrong password.");
  localStorage.setItem(SESSION_KEY, user.id);
  return user;
}

export function logout() {
  localStorage.removeItem(SESSION_KEY);
}

export async function currentUser(): Promise<User | null> {
  if (typeof window === "undefined") return null;
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  const user = await idbGet<User>(STORE_USERS, id);
  return user ?? null;
}

export async function saveRun(run: CrisisRun) {
  await idbPut(STORE_RUNS, run);
}

export async function deleteRun(runId: string) {
  const { idbDelete } = await import("./idb");
  await idbDelete(STORE_RUNS, runId);
}

export async function loadRuns(userId: string) {
  return getRunsForUser(userId) as Promise<CrisisRun[]>;
}
