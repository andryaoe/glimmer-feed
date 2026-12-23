const ADJECTIVES = [
  "Sunny", "Kind", "Warm", "Bright", "Gentle", "Hopeful", "Calm", "Curious",
  "Happy", "Brave", "Golden", "Quiet", "Lively", "Breezy", "Starry", "Radiant",
  "Peaceful", "Cozy", "Swift", "Cheerful"
];
const ANIMALS = [
  "Otter", "Sparrow", "Fox", "Panda", "Dolphin", "Robin", "Koala", "Turtle",
  "Deer", "Owl", "Firefly", "Falcon", "Penguin", "Seal", "Finch", "Badger",
  "Lynx", "Heron", "Swan", "Hedgehog"
];

const NAME_KEY = "glimmer_anon_name";
const LIKED_KEY = "glimmer_liked_ids";
const SAVED_KEY = "glimmer_saved_ids";
const SEEN_KEY = "glimmer_seen_ids";

function randomInt(max: number): number {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return arr[0] % max;
  }
  return Math.floor(Math.random() * max);
}

function generateFreshName(): string {
  const adj = ADJECTIVES[randomInt(ADJECTIVES.length)];
  const animal = ANIMALS[randomInt(ANIMALS.length)];
  const num = 100 + randomInt(899);
  return `${adj} ${animal} #${num}`;
}

export function getOrCreateAnonName(): string {
  if (typeof window === "undefined") return "Morning Guest";
  try {
    let saved = localStorage.getItem(NAME_KEY);
    if (!saved || saved === "Morning Guest") {
      saved = generateFreshName();
      localStorage.setItem(NAME_KEY, saved);
    }
    return saved;
  } catch {
    return generateFreshName();
  }
}

export function randomizeAnonName(): string {
  const fresh = generateFreshName();
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(NAME_KEY, fresh);
    } catch {
      // Abaikan jika storage diblokir
    }
  }
  return fresh;
}

export function setAnonName(newName: string): string {
  const clean = newName.trim().slice(0, 32);
  if (clean.length >= 2 && typeof window !== "undefined") {
    try {
      localStorage.setItem(NAME_KEY, clean);
    } catch {
      // Abaikan
    }
    return clean;
  }
  return getOrCreateAnonName();
}

export function getStoredIdSet(keyType: "liked" | "saved"): string[] {
  if (typeof window === "undefined") return [];
  const key = keyType === "liked" ? LIKED_KEY : SAVED_KEY;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function toggleStoredId(keyType: "liked" | "saved", id: string): boolean {
  if (typeof window === "undefined") return false;
  const key = keyType === "liked" ? LIKED_KEY : SAVED_KEY;
  try {
    const current = new Set(getStoredIdSet(keyType));
    let added = false;
    if (current.has(id)) {
      current.delete(id);
      added = false;
    } else {
      current.add(id);
      added = true;
    }
    localStorage.setItem(key, JSON.stringify(Array.from(current)));
    return added;
  } catch {
    return false;
  }
}

export function getSeenIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function markStorySeen(id: string) {
  if (typeof window === "undefined" || !id) return;
  try {
    const current = getSeenIds().filter((x) => x !== id);
    current.unshift(id);
    localStorage.setItem(SEEN_KEY, JSON.stringify(current.slice(0, 300)));
  } catch {
    // Abaikan jika penuh
  }
}
