'use client';

import React, { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useLanguage } from '../LanguageContext';
import { translations } from '../translations';
import { Mascot } from './Mascot';

export type NotFoundReason = 'pageNotFound' | 'unknownLink';

interface NotFoundCardProps {
  reason: NotFoundReason;
}

const subscribeToNothing = () => () => {};

export const NotFoundCard: React.FC<NotFoundCardProps> = ({ reason }) => {
  const { language } = useLanguage();
  const t = translations[language];
  const isMounted = useSyncExternalStore(subscribeToNothing, () => true, () => false);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center p-4 sm:p-6 md:p-8 bg-neo-ground">
      {isMounted && (
        <main
          data-testid="not-found"
          data-reason={reason}
          className="w-full max-w-md flex flex-col items-center gap-5 p-6 sm:p-8 rounded-2xl bg-neo-surface border-4 border-neo-ink box-shadow-hard text-center"
        >
          <Mascot className="w-28 h-28 sm:w-36 sm:h-36 pointer-events-none" mood="thinking" />
          <h1 className="text-2xl sm:text-3xl font-black text-neo-ink">{t[reason]}</h1>
          <Link
            href="/"
            className="px-8 py-4 font-black text-xl sm:text-2xl bg-neo-green text-black border-4 border-neo-ink rounded-full box-shadow-hard transition-all"
          >
            {t.backToGame}
          </Link>
        </main>
      )}
    </div>
  );
};
