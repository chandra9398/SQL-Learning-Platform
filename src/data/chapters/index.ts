import type { Chapter } from '@/types';

export const CHAPTERS: Chapter[] = [
  {
    id: 1,
    number: '01',
    title: 'Database Fundamentals',
    description: 'How applications store structured records in tables, rows, columns, and connected keys.',
    lessonSlugs: ['app-to-db', 'tables-rows-columns', 'keys-and-relationships'],
  },
  {
    id: 2,
    number: '02',
    title: 'SELECT Queries',
    description: 'Choose columns, compute derived expressions, alias fields, and eliminate duplicates.',
    lessonSlugs: ['select-columns', 'aliases-and-expressions', 'distinct-values'],
  },
  {
    id: 3,
    number: '03',
    title: 'Filtering and Sorting',
    description: 'Narrow results with WHERE, Boolean logic, NULL-safe predicates, ORDER BY, and LIMIT.',
    lessonSlugs: ['where-conditions', 'and-or-null', 'order-and-limit'],
  },
  {
    id: 4,
    number: '04',
    title: 'SQL Joins',
    description: 'Combine normalized tables across foreign keys with INNER, LEFT, RIGHT, FULL, and self-joins.',
    lessonSlugs: ['inner-join', 'left-right-full-join', 'self-and-multi-join'],
  },
  {
    id: 5,
    number: '05',
    title: 'Aggregation',
    description: 'Collapse rows into summaries using COUNT, SUM, AVG, MIN, MAX, GROUP BY, and HAVING.',
    lessonSlugs: ['aggregate-functions', 'group-by', 'having-vs-where'],
  },
  {
    id: 6,
    number: '06',
    title: 'Subqueries and CTEs',
    description: 'Break complex questions into nested queries, EXISTS checks, CTEs, recursive trees, and sets.',
    lessonSlugs: ['subqueries', 'ctes', 'recursive-ctes-sets'],
  },
  {
    id: 7,
    number: '07',
    title: 'Window Functions',
    description: 'Rank, partition, accumulate running totals, and compare neighboring rows without collapsing them.',
    lessonSlugs: ['window-over-partition', 'ranking-functions', 'running-totals-lag-lead'],
  },
  {
    id: 8,
    number: '08',
    title: 'Indexes and Query Performance',
    description: 'Understand B-tree lookups, composite index order, write tradeoffs, and query plans.',
    lessonSlugs: ['btree-indexes', 'composite-and-cost', 'explain-query-plan'],
  },
  {
    id: 9,
    number: '09',
    title: 'Transactions and Database Design',
    description: 'Modify rows safely, keep operations atomic with transactions, and normalize schemas.',
    lessonSlugs: ['insert-update-delete', 'transactions-acid', 'normalization-design'],
  },
];
