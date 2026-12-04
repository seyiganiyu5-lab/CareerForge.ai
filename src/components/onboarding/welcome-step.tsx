'use client';

import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { LogoMark } from '@/components/brand/logo-mark';
import { useTranslations } from '@/i18n/provider';
import { Button } from '@/components/ui/button';

interface WelcomeStepProps {
  onNext: () => void;
}

export default function WelcomeStep({ onNext }: WelcomeStepProps) {
  const t = useTranslations('auth.onboarding.welcome');

  return (
    <div className="flex flex-col items-center justify-center text-center px-4 py-8">
      <LogoMark className="w-12 h-12 mb-8" />

      {/* Title */}
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="text-3xl sm:text-4xl font-display text-foreground mb-3"
      >
        {t('title')}
      </motion.h1>

      {/* Subtitle */}
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.45 }}
        className="text-sm sm:text-base text-muted-foreground font-body max-w-xs mb-10 leading-relaxed"
      >
        {t('subtitle')}
      </motion.p>

      {/* Get Started Button */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.6 }}
      >
        <Button
          onClick={onNext}
          size="lg"
          className="font-body font-medium h-11 px-6 group"
        >
          {t('getStarted')}
          <ArrowRight className="w-4 h-4 ml-1 transition-transform duration-150 group-hover:translate-x-0.5" />
        </Button>
      </motion.div>
    </div>
  );
}