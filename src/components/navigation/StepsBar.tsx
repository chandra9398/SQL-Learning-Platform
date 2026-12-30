import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { LessonStep } from '@/types';

interface StepsBarProps {
  steps: LessonStep[];
  currentStep: number;
  completedStepMap: Record<string, boolean>;
  lessonSlug: string;
  onSelectStep: (stepNumber: number) => void;
}

export function StepsBar({
  steps,
  currentStep,
  completedStepMap,
  lessonSlug,
  onSelectStep,
}: StepsBarProps) {
  const { t } = useTranslation('lessons');
  const scrollRef = useRef<HTMLDivElement>(null);

  const nudge = (dx: number) => {
    scrollRef.current?.scrollBy({ left: dx, behavior: 'smooth' });
  };

  return (
    <div className="sq-steps-bar" role="navigation" aria-label="Lesson steps">
      <button
        type="button"
        className="sq-hud-btn"
        onClick={() => (currentStep > 1 ? onSelectStep(currentStep - 1) : nudge(-120))}
        aria-label="Previous step"
        disabled={currentStep <= 1}
        style={{ opacity: currentStep <= 1 ? 0.35 : 1 }}
      >
        <ChevronLeft size={16} />
      </button>

      <div ref={scrollRef} className="sq-steps-scroll">
        {steps.map((step) => {
          const active = step.stepNumber === currentStep;
          const done = Boolean(completedStepMap[`${lessonSlug}:${step.stepNumber}`]);
          return (
            <button
              key={step.id}
              type="button"
              className={`sq-step-pill ${active ? 'is-active' : ''} ${done ? 'is-done' : ''}`}
              onClick={() => onSelectStep(step.stepNumber)}
              aria-current={active ? 'step' : undefined}
            >
              <span
                style={{
                  fontFamily: 'var(--mono)',
                  fontSize: 10.5,
                  opacity: active ? 0.85 : 0.7,
                }}
              >
                {done && !active ? <Check size={12} /> : step.stepNumber}
              </span>
              <span>{t(`steps.${step.id}.shortLabel`, { defaultValue: step.shortLabel ?? `Step ${step.stepNumber}` })}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="sq-hud-btn"
        onClick={() =>
          currentStep < steps.length ? onSelectStep(currentStep + 1) : nudge(120)
        }
        aria-label="Next step"
        disabled={currentStep >= steps.length}
        style={{ opacity: currentStep >= steps.length ? 0.35 : 1 }}
      >
        <ChevronRight size={16} />
      </button>
    </div>
  );
}
