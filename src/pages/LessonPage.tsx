import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppHeader } from '@/components/layout/AppHeader';
import { CourseDrawer } from '@/components/layout/CourseDrawer';
import { FlowCanvas } from '@/components/animations/FlowCanvas';
import { StepsBar } from '@/components/navigation/StepsBar';
import { StepCard } from '@/components/animations/StepCard';
import { ResultCard } from '@/components/query-results/ResultCard';
import { SqlCard } from '@/components/sql-editor/SqlCard';
import {
  getChapterForLesson,
  getNextLesson,
  LESSON_BY_SLUG,
} from '@/data/lessons';
import { getAllTableSnapshots, runLessonQuery } from '@/engine/sql/sqliteEngine';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useAppStore } from '@/store/useAppStore';
import type { ProvenanceToken } from '@/engine/visualization/provenance';
import type { SqlQueryResult } from '@/types';
import { NotFound } from './NotFound';

interface LessonPageProps {
  defaultSlug?: string;
}

export function LessonPage({ defaultSlug }: LessonPageProps) {
  const params = useParams();
  const navigate = useNavigate();
  const slug = params.slug ?? defaultSlug ?? 'app-to-db';
  const rawStep = Number(params.step ?? '1');

  const lesson = LESSON_BY_SLUG[slug];
  const chapter = getChapterForLesson(slug);
  const nextLesson = getNextLesson(slug);

  const pinSetting = useAppStore((s) => s.settings.pinSidebar);
  const isWideDesktop = useMediaQuery('(min-width: 1281px)');
  const pinSidebar = pinSetting && isWideDesktop;
  const completedSteps = useAppStore((s) => s.completedSteps);
  const markStepVisited = useAppStore((s) => s.markStepVisited);
  const setSearchOpen = useAppStore((s) => s.setSearchOpen);
  const setDrawerOpen = useAppStore((s) => s.setDrawerOpen);
  const setSettingsOpen = useAppStore((s) => s.setSettingsOpen);

  const [tableData, setTableData] = useState<
    Record<string, { columns: string[]; rows: (string | number | null)[][] }>
  >({});
  const [result, setResult] = useState<SqlQueryResult | null>(null);
  const [hover, setHover] = useState<ProvenanceToken | null>(null);
  const [replayKey, setReplayKey] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const [autoplaying, setAutoplaying] = useState(false);

  const safeStepNum = lesson
    ? Math.min(Math.max(1, Number.isFinite(rawStep) ? rawStep : 1), lesson.steps.length)
    : 1;
  const step = lesson?.steps[safeStepNum - 1];

  // Load canonical table snapshots once from sql.js
  useEffect(() => {
    let active = true;
    getAllTableSnapshots().then((snap) => {
      if (active) setTableData(snap);
    });
    return () => {
      active = false;
    };
  }, []);

  // Execute current step's SQL safely against isolated sql.js
  useEffect(() => {
    if (!step) return;
    setHover(null);
    let active = true;
    if (!step.executeSql) {
      setResult(null);
      return;
    }
    runLessonQuery(step.sql, step.setupSql).then((res) => {
      if (active) setResult(res);
    });
    return () => {
      active = false;
    };
  }, [step]);

  // Persist visited progress
  useEffect(() => {
    if (!lesson || !step) return;
    markStepVisited(lesson.slug, step.stepNumber, lesson.steps.length);
  }, [lesson, step, markStepVisited]);

  const goStep = useCallback(
    (num: number) => {
      if (!lesson) return;
      const clamped = Math.min(Math.max(1, num), lesson.steps.length);
      navigate(`/lessons/${lesson.slug}/${clamped}`, { replace: false });
    },
    [lesson, navigate],
  );

  const handleNext = useCallback(() => {
    if (!lesson) return;
    if (safeStepNum < lesson.steps.length) {
      goStep(safeStepNum + 1);
    } else if (nextLesson) {
      navigate(`/lessons/${nextLesson.slug}/1`);
    }
  }, [lesson, safeStepNum, goStep, nextLesson, navigate]);

  const handlePrev = useCallback(() => {
    if (safeStepNum > 1) {
      goStep(safeStepNum - 1);
    }
  }, [safeStepNum, goStep]);

  // Autoplay steps timer
  useEffect(() => {
    if (!autoplaying || !lesson) return;
    const id = window.setInterval(() => {
      if (safeStepNum < lesson.steps.length) {
        goStep(safeStepNum + 1);
      } else {
        goStep(1);
      }
    }, 3600);
    return () => window.clearInterval(id);
  }, [autoplaying, lesson, safeStepNum, goStep]);

  const shortcutHandlers = useMemo(
    () => ({
      onSearch: () => setSearchOpen(true),
      onAutoplay: () => setAutoplaying((a) => !a),
      onReplay: () => setReplayKey((k) => k + 1),
      onResetView: () => setResetSignal((s) => s + 1),
      onPrevStep: handlePrev,
      onNextStep: handleNext,
      onEscape: () => {
        setSearchOpen(false);
        setDrawerOpen(false);
        setSettingsOpen(false);
      },
    }),
    [handlePrev, handleNext, setSearchOpen, setDrawerOpen, setSettingsOpen],
  );
  useKeyboardShortcuts(shortcutHandlers);

  if (!lesson || !chapter || !step) {
    return <NotFound />;
  }

  return (
    <div className={`app-shell ${pinSidebar ? 'app-shell--pinned' : ''}`}>
      <AppHeader />

      {pinSidebar && <CourseDrawer currentSlug={lesson.slug} pinned />}

      <main className="sq-center">
        <FlowCanvas
          chapter={chapter}
          lesson={lesson}
          step={step}
          tableData={tableData}
          result={result}
          hover={hover}
          onHoverRow={setHover}
          replayKey={replayKey}
          autoplaying={autoplaying}
          onToggleAutoplay={() => setAutoplaying((a) => !a)}
          onReplay={() => setReplayKey((k) => k + 1)}
          resetSignal={resetSignal}
        />

        <StepsBar
          steps={lesson.steps}
          currentStep={safeStepNum}
          completedStepMap={completedSteps}
          lessonSlug={lesson.slug}
          onSelectStep={goStep}
        />
      </main>

      <aside className="sq-right">
        <StepCard
          step={step}
          totalSteps={lesson.steps.length}
          hasNextLesson={Boolean(nextLesson)}
          onPrev={handlePrev}
          onNext={handleNext}
          onReplay={() => setReplayKey((k) => k + 1)}
        />
        <ResultCard step={step} result={result} hover={hover} onHoverRow={setHover} />
        <SqlCard step={step} />
      </aside>
    </div>
  );
}
