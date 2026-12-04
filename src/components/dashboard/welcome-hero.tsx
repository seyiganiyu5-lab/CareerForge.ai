'use client';

import { useSyncExternalStore } from 'react';
import { useTranslations } from '@/i18n/provider';
import { useAuth } from '@/lib/auth/context';

type DayPart = 'hello' | 'goodMorning' | 'goodAfternoon' | 'goodEvening';

/** Part of the day on the user's own clock (morning 5–12, afternoon 12–18, evening otherwise). */
function dayPart(): DayPart {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'goodMorning';
  if (hour >= 12 && hour < 18) return 'goodAfternoon';
  return 'goodEvening';
}

// Re-check every minute so the greeting changes while the page stays open
function subscribeToClock(onChange: () => void) {
  const timer = setInterval(onChange, 60_000);
  return () => clearInterval(timer);
}

export default function WelcomeHero() {
  const t = useTranslations('dashboard.welcome');
  const { user } = useAuth();

  // The server doesn't know the user's time zone: it renders a neutral
  // "Hello" and the browser swaps in the right greeting for its local time
  const greeting = t(useSyncExternalStore(subscribeToClock, dayPart, () => 'hello' as DayPart));

  const firstName = user?.first_name || 'User';

  // A page header, not a decorated card: the time of day, then the person
  return (
    <div className="opacity-0 animate-[slideUpLg_0.4s_cubic-bezier(0.22,1,0.36,1)_forwards]">
      <p className="text-sm text-muted-foreground font-body">{greeting}</p>
      <h1 className="mt-1 text-3xl md:text-4xl font-display text-foreground">
        {t('greeting', { name: firstName })}
      </h1>
      <p className="mt-2 text-muted-foreground font-body text-sm md:text-base max-w-lg">
        {t('message')}
      </p>
    </div>
  );
}