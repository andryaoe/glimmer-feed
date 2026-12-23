const ADJECTIVES = [
  "Sunny", "Kind", "Warm", "Bright", "Gentle", "Hopeful", "Calm", "Curious", "Happy", "Brave"
];
const ANIMALS = [
  "Otter", "Sparrow", "Fox", "Panda", "Dolphin", "Robin", "Koala", "Turtle", "Deer", "Owl"
];

const NAME_KEY = "glimmer_anon_name";
const LIKED_KEY = "glimmer_liked_ids";
const SAVED_KEY = "glimmer_saved_ids";

export function getOrCreateAnonName(): string {
  if (typeof window === "undefined") return "Morning Guest";
  let saved = localStorage.getItem(NAME_KEY);
  if (!saved) {
    const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const animal = ANIMALS[Math.floor(Math.random() * ANIMALS.length)];
    const num = Math.floor(10 + Math.random() * 89);
    saved = `${adj} ${animal} #${num}`;
    localStorage.setItem(NAME_KEY, saved);
  }
  return saved;
}

export function setAnonName(newName: string): string {
  const clean = newName.trim().slice(0, 32);
  if (clean.length >= 2 && typeof window !== "undefined") {
    localStorage.setItem(NAME_KEY, clean);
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
}

const SEEN_KEY = "glimmer_seen_ids";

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
    // Abaikan jika storage penuh
  }
}
