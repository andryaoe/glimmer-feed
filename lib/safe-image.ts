export function getCoverFallback(category = "Kindness", seed = "1"): string {
  return `/api/cover?cat=${encodeURIComponent(category)}&seed=${encodeURIComponent(seed.slice(0, 6))}`;
}

export function resolveStoryImage(url: string | null | undefined, category = "Kindness", id = "1"): string {
  if (!url || url.includes("upload.wikimedia.org/wikipedia/commons/thumb/")) {
    return getCoverFallback(category, id);
  }
  return url;
}
