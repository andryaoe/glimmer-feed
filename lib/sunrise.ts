import type { Story } from "@/types/story";

const COUNTRY_LONGITUDES: Record<string, number> = {
  "New Zealand": 174,
  Australia: 135,
  Japan: 138,
  "South Korea": 127,
  Philippines: 121,
  Indonesia: 107,
  Vietnam: 106,
  Singapore: 104,
  Malaysia: 102,
  Thailand: 101,
  Bhutan: 90,
  Nepal: 84,
  India: 78,
  Kenya: 37,
  Rwanda: 30,
  "South Africa": 25,
  Finland: 25,
  Sweden: 16,
  Norway: 10,
  Germany: 10,
  Italy: 12,
  Switzerland: 8,
  Nigeria: 8,
  Netherlands: 5,
  France: 2,
  Ghana: -1,
  "United Kingdom": -2,
  UK: -2,
  Spain: -4,
  Morocco: -7,
  Portugal: -8,
  Iceland: -19,
  Brazil: -48,
  Chile: -71,
  Colombia: -74,
  Peru: -75,
  "Costa Rica": -84,
  USA: -95,
  Mexico: -102,
  Canada: -106
};

export function getLocalHourForCountry(country: string, now = new Date()): number | null {
  const lon = COUNTRY_LONGITUDES[country];
  if (lon === undefined) return null;
  const utcHours = now.getUTCHours() + now.getUTCMinutes() / 60;
  return (((utcHours + lon / 15) % 24) + 24) % 24;
}

export function isMorningInCountry(country: string, now = new Date()): boolean {
  const h = getLocalHourForCountry(country, now);
  if (h === null) return false;
  return h >= 5 && h <= 10.5;
}

export function getCurrentSunriseCountries(now = new Date()): string[] {
  const entries = Object.keys(COUNTRY_LONGITUDES)
    .filter((c) => c !== "UK")
    .map((country) => {
      const h = getLocalHourForCountry(country, now) ?? 12;
      const distFromDawn = Math.abs(h - 7.5);
      return { country, h, distFromDawn };
    })
    .filter((x) => x.h >= 5 && x.h <= 10.5)
    .sort((a, b) => a.distFromDawn - b.distFromDawn);

  return entries.slice(0, 4).map((e) => e.country);
}

export function getSunriseSummary(now = new Date()): string {
  const countries = getCurrentSunriseCountries(now);
  if (countries.length === 0) return "Sunrise is waking up the world right now";
  return `Morning light is hitting ${countries.slice(0, 3).join(", ")} right now`;
}

export function sortStoriesBySunrise(stories: Story[], now = new Date()): Story[] {
  return [...stories].sort((a, b) => {
    const aMorning = isMorningInCountry(a.country, now) ? 1 : 0;
    const bMorning = isMorningInCountry(b.country, now) ? 1 : 0;
    if (aMorning !== bMorning) return bMorning - aMorning;
    // Jika sama-sama bukan pagi atau sama-sama pagi, beri bobot pada lokasi non-Global dulu
    const aLocal = a.country !== "Global" ? 1 : 0;
    const bLocal = b.country !== "Global" ? 1 : 0;
    return bLocal - aLocal;
  });
}
