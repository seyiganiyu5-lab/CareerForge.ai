'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import { useLocale } from '@/i18n/provider';
import { getLocalized } from '@/types/content';
import type { BlogPost, BlogCategory } from '@/types/content';
import { blogCategories } from '@/data/blog-posts';

interface BlogCardProps {
  post: BlogPost;
  index?: number;
}

function getCategoryColor(_slug: string): string {
  return 'text-muted-foreground';
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase();
}

function getAuthorColor(_name: string): string {
  return 'bg-secondary text-foreground';
}

export default function BlogCard({ post, index = 0 }: BlogCardProps) {
  const { locale } = useLocale();
  const local = getLocalized(post, locale);
  const category = blogCategories.find((c) => c.slug === post.category);
  const categoryColorClass = getCategoryColor(post.category);
  const authorColorClass = getAuthorColor(post.author.name);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <Link href={`/blog/${post.slug}`}>
        <div className="rounded-2xl border border-border bg-card overflow-hidden transition-colors duration-200 group h-full flex flex-col">
          {/* Featured Image Placeholder */}
          <div className="h-48 bg-secondary relative overflow-hidden">
            <span aria-hidden="true" className="absolute left-5 bottom-5 font-display text-2xl text-foreground/70">
              {category ? getLocalized(category, locale) : ''}
            </span>
          </div>

          {/* Content */}
          <div className="p-5 flex flex-col flex-1">
            {/* Category Badge */}
            {category && (
              <span
                className={`inline-block self-start text-xs font-medium mb-3 font-body ${categoryColorClass}`}
              >
                {getLocalized(category, locale)}
              </span>
            )}

            {/* Title */}
            <h3 className="font-heading font-semibold text-foreground mb-2 group-hover:text-brand transition-colors leading-snug line-clamp-2">
              {local.title}
            </h3>

            {/* Description */}
            <p className="text-sm text-muted-foreground font-body leading-relaxed mb-4 line-clamp-2 flex-1">
              {local.description}
            </p>

            {/* Meta: Author, Date, Reading Time */}
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <div className="flex items-center gap-2">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${authorColorClass}`}
                >
                  {getInitials(post.author.name)}
                </div>
                <span className="text-xs text-muted-foreground font-body truncate max-w-[120px]">
                  {post.author.name}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground font-body">
                <span className="hidden sm:inline">
                  {new Date(local.publishedDate).toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-US', {
                    month: 'short',
                    day: 'numeric',
                  })}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {local.readingTime}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}