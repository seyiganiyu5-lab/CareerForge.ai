'use client';

import { useTranslations } from '@/i18n/provider';
import Link from 'next/link';
import { LogoMark } from '@/components/brand/logo-mark';
import { organizationsEnabled } from '@/lib/enterprise/enabled';

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <LogoMark className="w-7 h-7 shrink-0" />
      <span className="font-heading text-lg font-semibold text-foreground">
        Hassify CV
      </span>
    </div>
  );
}

export default function Footer() {
  const t = useTranslations('footer');

  return (
    <footer className="mt-auto border-t border-border bg-background py-12 md:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8">
          {/* Brand column */}
          <div className="col-span-2">
            <Logo />
            <p className="text-muted-foreground text-sm mt-4 max-w-xs font-body">
              {t('tagline')}
            </p>
          </div>

          {/* Product column */}
          <div>
            <h4 className="font-medium text-sm mb-4 font-body">
              {t('product.title')}
            </h4>
            <ul className="space-y-3">
              <li>
                <a href="/resume-builder" className="text-sm text-muted-foreground hover:text-foreground transition-colors font-body">
                  {t('product.resumeBuilder')}
                </a>
              </li>
              <li>
                <a href="/cover-letters" className="text-sm text-muted-foreground hover:text-foreground transition-colors font-body">
                  {t('product.coverLetterGenerator')}
                </a>
              </li>
              <li>
                <a href="/#templates" className="text-sm text-muted-foreground hover:text-foreground transition-colors font-body">
                  {t('product.templates')}
                </a>
              </li>
              <li>
                <a href="/enterprise" className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground hover:text-foreground transition-colors font-body">
                  {t('product.enterprise')}
                  {!organizationsEnabled() && <span className="whitespace-nowrap text-xs border border-border rounded-full px-2 py-0.5">{t('product.comingSoon')}</span>}
                </a>
              </li>
            </ul>
          </div>

          {/* Company column */}
          <div>
            <h4 className="font-medium text-sm mb-4 font-body">
              {t('company.title')}
            </h4>
            <ul className="space-y-3">
              <li>
                <a href="/#about" className="text-sm text-muted-foreground hover:text-foreground transition-colors font-body">
                  {t('company.about')}
                </a>
              </li>
              <li>
                <a href={organizationsEnabled() ? '/enterprise#contact' : '/help'} className="text-sm text-muted-foreground hover:text-foreground transition-colors font-body">
                  {t('company.contact')}
                </a>
              </li>
            </ul>
          </div>

          {/* Resources column */}
          <div>
            <h4 className="font-medium text-sm mb-4 font-body">
              {t('resources.title')}
            </h4>
            <ul className="space-y-3">
              <li>
                <Link href="/help" className="text-sm text-muted-foreground hover:text-foreground transition-colors font-body">
                  {t('resources.helpCenter')}
                </Link>
              </li>
              <li>
                <Link href="/blog" className="text-sm text-muted-foreground hover:text-foreground transition-colors font-body">
                  {t('resources.blog')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal column */}
          <div className="col-span-2 md:col-span-1">
            <h4 className="font-medium text-sm mb-4 font-body">
              {t('legal.title')}
            </h4>
            <ul className="space-y-3">
              <li>
                <Link href="/privacy-policy" className="text-sm text-muted-foreground hover:text-foreground transition-colors font-body">
                  {t('legal.privacy')}
                </Link>
              </li>
              <li>
                <Link href="/terms-of-service" className="text-sm text-muted-foreground hover:text-foreground transition-colors font-body">
                  {t('legal.terms')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-12 border-t border-border pt-6">
          <p className="text-muted-foreground text-sm font-body">
            {t('copyright', { year: new Date().getFullYear() })}
          </p>
        </div>
      </div>
    </footer>
  );
}