export type TableTone = 'a' | 'b' | 'c';

export interface ColumnDef {
  name: string;
  type: 'INTEGER' | 'TEXT' | 'REAL' | 'NUMERIC';
  primaryKey?: boolean;
  nullable?: boolean;
  unique?: boolean;
  foreignKey?: {
    table: string;
    column: string;
    colorIndex: number;
  };
  description: string;
}

export interface TableSchema {
  id: number;
  name: string;
  tone: TableTone;
  label: string;
  description: string;
  columns: ColumnDef[];
  rowCount: number;
  position: { x: number; y: number };
}

export type StepTag = 'concept' | 'query' | 'result' | 'warn' | 'pattern' | 'change';

export type AppPreviewMode =
  | 'empty'
  | 'products'
  | 'customers'
  | 'orders'
  | 'order_items'
  | 'metrics'
  | 'org'
  | 'search'
  | 'plan'
  | 'transaction';

export interface CanvasCallout {
  zone: 'db' | 'res' | 'ui';
  text: string;
  tone?: 'default' | 'ok' | 'warn' | 'c';
}

export interface BTreeStepConfig {
  indexName: string;
  totalKeys: number;
  targetKey: number;
  visitedNodes: string[];
  hops: number;
  seqScans: number;
}

export interface QueryPlanStepConfig {
  label: string;
  usesIndex: boolean;
  rowsScanned: number;
  totalRows: number;
  detail: string;
}

export interface TxStepConfig {
  phase: 'begin' | 'debit' | 'credit' | 'error' | 'rollback' | 'commit';
  fromAccount: { name: string; balance: number };
  toAccount: { name: string; balance: number };
  statusText: string;
}

export interface LessonStep {
  id: string;
  stepNumber: number;
  tag: StepTag;
  title: string;
  prose: string[];
  sql: string;
  /** Whether to actually execute `sql` against sql.js. False for DDL/concept steps or illustrative queries. */
  executeSql?: boolean;
  /** Setup SQL executed in a scratch clone for write/transaction demos (never mutates main DB). */
  setupSql?: string[];
  /** Highlighted 1-indexed line range inside `sql`. */
  highlightLines?: [number, number];
  /** Execution-order clauses shown under the SQL card. */
  clauses?: string[];
  /** Active clause in the execution-order bar. */
  activeClause?: string;
  /** Tables rendered in the DATABASE zone of the canvas. */
  tables: string[];
  /** Highlighted columns per table: { products: ['name', 'price'] } */
  highlightCols?: Record<string, string[]>;
  /** Focused row IDs per table: { products: [3] } */
  focusRows?: Record<string, (string | number)[]>;
  /** Row visual state override per table: 'match' | 'dim' | 'unmatched' | 'warn' | 'ok' */
  rowStates?: Record<string, Record<string, 'match' | 'dim' | 'unmatched' | 'warn' | 'ok'>>;
  /** Show FK connector arrows between displayed tables. */
  showFkLinks?: boolean;
  /** Column in result rows used to trace hover lineage back to DB rows (e.g. 'id', 'customer_id', 'order_id'). */
  traceColumn?: {
    table: string;
    resultCol: string;
    dbCol?: string;
  };
  /** Secondary trace column for joined tables. */
  traceColumnB?: {
    table: string;
    resultCol: string;
    dbCol?: string;
  };
  /** Segment color mapping for result columns ('a' | 'b' | 'c'). */
  resultSegmentTones?: Record<string, TableTone>;
  /** App preview configuration. */
  appPreview: {
    mode: AppPreviewMode;
    url: string;
    heading: string;
    subtitle?: string;
    emptyText?: string;
    metricLabel?: string;
  };
  callouts?: CanvasCallout[];
  btree?: BTreeStepConfig;
  queryPlan?: QueryPlanStepConfig[];
  transaction?: TxStepConfig;
  /** Short step label shown in the bottom Steps Bar. */
  shortLabel?: string;
  /** Force a static empty/custom explanation for result card when SQL is DDL. */
  resultEmptyNote?: string;
}

export interface Lesson {
  slug: string;
  chapterId: number;
  title: string;
  summary: string;
  objectives: string[];
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  estimatedMinutes: number;
  steps: LessonStep[];
}

export interface Chapter {
  id: number;
  number: string;
  title: string;
  description: string;
  lessonSlugs: string[];
}

export interface SqlQueryResult {
  columns: string[];
  rows: (string | number | null)[][];
  rowCount: number;
  executionMs: number;
  error?: string;
  plan?: { id: number; parent: number; detail: string }[];
}

export interface SqlChallenge {
  id: string;
  chapterId: number;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  title: string;
  prompt: string;
  hint: string;
  starterSql: string;
  solutionSql: string;
  expectedSql: string;
  orderSensitive?: boolean;
}

export interface CheatsheetSection {
  chapterId: number;
  title: string;
  summary: string;
  items: {
    syntax: string;
    description: string;
    example: string;
  }[];
}

export type ThemeMode = 'light' | 'dark';
export type LocaleCode = 'en' | 'te' | 'hi' | 'ta' | 'kn' | 'ml';
export type DensityMode = 'comfortable' | 'compact';

export interface AppSettings {
  density: DensityMode;
  showExecutionOrder: boolean;
  cameraFollow: boolean;
  reducedMotion: boolean;
  pinSidebar: boolean;
}
