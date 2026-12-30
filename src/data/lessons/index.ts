import { CHAPTERS } from '@/data/chapters';
import { ch01Lessons } from './ch01-fundamentals';
import { ch02Lessons } from './ch02-select';
import { ch03Lessons } from './ch03-filtering';
import { ch04Lessons } from './ch04-joins';
import { ch05Lessons } from './ch05-aggregation';
import { ch06Lessons } from './ch06-subqueries-cte';
import { ch07Lessons } from './ch07-windows';
import { ch08Lessons } from './ch08-indexes';
import { ch09Lessons } from './ch09-transactions';
import type { Chapter, Lesson } from '@/types';

export const ALL_LESSONS: Lesson[] = [
  ...ch01Lessons,
  ...ch02Lessons,
  ...ch03Lessons,
  ...ch04Lessons,
  ...ch05Lessons,
  ...ch06Lessons,
  ...ch07Lessons,
  ...ch08Lessons,
  ...ch09Lessons,
];

export const LESSON_BY_SLUG: Record<string, Lesson> = Object.fromEntries(
  ALL_LESSONS.map((l) => [l.slug, l]),
);

export const TOTAL_STEPS = ALL_LESSONS.reduce((sum, l) => sum + l.steps.length, 0);

export function getChapterForLesson(slug: string): Chapter | undefined {
  const lesson = LESSON_BY_SLUG[slug];
  if (!lesson) return undefined;
  return CHAPTERS.find((c) => c.id === lesson.chapterId);
}

export function getNextLesson(slug: string): Lesson | undefined {
  const idx = ALL_LESSONS.findIndex((l) => l.slug === slug);
  return idx >= 0 && idx < ALL_LESSONS.length - 1 ? ALL_LESSONS[idx + 1] : undefined;
}

export function getPrevLesson(slug: string): Lesson | undefined {
  const idx = ALL_LESSONS.findIndex((l) => l.slug === slug);
  return idx > 0 ? ALL_LESSONS[idx - 1] : undefined;
}
