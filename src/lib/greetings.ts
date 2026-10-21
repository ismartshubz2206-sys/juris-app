/**
 * JURIS — personalised home-screen greetings.
 *
 * Pure and dependency-free by design:
 *   - No render-time randomness and no hidden clock reads — every function
 *     is deterministic for its inputs, so React renders stay stable and
 *     hydration-safe.
 *   - The daily selection is a hash of the local calendar date, so the
 *     greeting and its affectionate subtitle stay fixed for the whole day
 *     without any storage, timers, or API calls.
 */

export type TimeBand = "morning" | "afternoon" | "evening" | "night";

export const NICKNAME = "Mesup";

/** Local-hour → band: morning 05:00–11:59, afternoon 12:00–16:59, evening 17:00–20:59, night 21:00–04:59. */
export function bandForHour(hour: number): TimeBand {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "afternoon";
  if (hour >= 17 && hour < 21) return "evening";
  return "night";
}

export const GREETINGS: Record<TimeBand, string[]> = {
  morning: [
    "Good morning, Mesup 🦋",
    "Morning, my cute butterfly 💜",
    "Good morning, bacchu ✨",
    "Good morning, Mesup — here's a sunflower for u baccha ☀️",
    "LOVE YOU<3000 bacchu💫",
  ],
  afternoon: [
    "Good afternoon, Mesup 🦋",
    "Hey, my cute butterfly. Taking a little study break? 💜",
    "Good afternoon, Mesup. my cute robot shubz is cheering for you always 🤖",
    "Good afternoon, my little genius ✨",
    "Hi, Mesup — one topic at a time, at your own pace 🌤️",
  ],
  evening: [
    "Good evening, Mesup ✨",
    "Hey, my cute butterfly. How was your day? 🦋",
    "Evening, Mesup. Let's make a little progress together 💜",
    "Good evening, Mesup — proud of you, always 💫",
    "Good evening, cute butterfly. Your little robot saved you a spot 🤖",
  ],
  night: [
    "Still studying, Mesup? Remember to rest too, bacchu 🌙",
    "Good night, Mesup. hamesha apna dhyaan rakha karo bacchu 💜",
    "Your tiny robot wishes you a peaceful night 🤖",
    "Good night, cute butterfly — tomorrow we go again 🦋",
    "Late-night law, Mesup? Sleep is a legal right too 🌙",
  ],
};

/** Everyday affectionate subtitles — shown most days. */
export const SUBTITLES: string[] = [
  "Just a tiny reminder that someone believes in you and thinks about you 💗",
  "Hamesha apna dhyaan rakhna baccha 💜",
  "Don't forget to be proud of yourself, cute butterfly 🦋",
  "One little step at a time — you've got this, Mesup 💜",
  "You're capable of so much more than you realise ✨",
];

/** The extra-special line — appears only occasionally (≈13% of days). */
export const RARE_SUBTITLES: string[] = [
  "I miss u a little extra today, Mesup 🥹❤️",
  "Sending you a little extra love today, bacchu 🥹💜",

  "I miss u soo much today, Mesup 🥹❤️",
  " LOVE YOU<3000🥹💜",
];

/** Deterministic string hash (same input → same number; no storage needed). */
function hash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

export interface DailyGreeting {
  band: TimeBand;
  greeting: string;
  subtitle: string;
  /** True only on the occasional days that show the extra-special line. */
  isRare: boolean;
}

/**
 * The personalised greeting for a moment in local time.
 *
 * Deterministic for the calendar day — the subtitle is fixed for the whole
 * local day, and the greeting for the whole day-band — so calling this any
 * number of times for the same moment never produces new randomness.
 */
export function dailyGreeting(date: Date): DailyGreeting {
  const band = bandForHour(date.getHours());
  const dayKey = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

  const pool = GREETINGS[band];
  const greeting = pool[hash(`${dayKey}|${band}`) % pool.length];

  const dayHash = hash(dayKey);
  const isRare = dayHash % 100 < 13; // ≈13% of days show the special line
  const subtitlePool = isRare ? RARE_SUBTITLES : SUBTITLES;
  const subtitle = subtitlePool[hash(`subtitle|${dayKey}`) % subtitlePool.length];

  return { band, greeting, subtitle, isRare };
}
