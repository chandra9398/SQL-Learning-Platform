import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { LessonStep } from '@/types';

interface StepCardProps {
  step: LessonStep;
  totalSteps: number;
  hasNextLesson: boolean;
  onPrev: () => void;
  onNext: () => void;
  onReplay: () => void;
}

export function StepCard({
  step,
  totalSteps,
  hasNextLesson,
  onPrev,
  onNext,
  onReplay,
}: StepCardProps) {
  const { t } = useTranslation(['common', 'lessons']);
  const isFirst = step.stepNumber <= 1;
  const isLast = step.stepNumber >= totalSteps;

  const title = t(`lessons:steps.${step.id}.title`, { defaultValue: step.title });
  const rawProse = t(`lessons:steps.${step.id}.prose`, { returnObjects: true, defaultValue: step.prose });
  const prose = Array.isArray(rawProse) ? (rawProse as string[]) : step.prose;

  return (
    <motion.section
      key={step.id}
      initial={{ opacity: 0.35, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="sq-card sq-step-card"
      aria-label={t('common:stepCard.stepOf', { current: step.stepNumber, total: totalSteps })}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <span className="sq-step-no">
          {t('common:stepCard.stepOf', { current: step.stepNumber, total: totalSteps })}
        </span>
        <span className={`sq-tag ${step.tag !== 'concept' ? `sq-tag--${step.tag}` : ''}`}>
          {t(`common:stepCard.tags.${step.tag}`)}
        </span>
      </div>

      <h2 className="sq-step-title">{title}</h2>

      <div className="sq-step-prose">
        {prose.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <button
          type="button"
          className="sq-btn"
          onClick={onPrev}
          disabled={isFirst}
          style={{ padding: '0 12px' }}
        >
          <ArrowLeft size={15} />
          {t('common:stepCard.back')}
        </button>

        <button
          type="button"
          className="sq-btn"
          onClick={onReplay}
          title={`${t('common:stepCard.replay')} (R)`}
          aria-label={t('common:stepCard.replay')}
          style={{ width: 40, padding: 0 }}
        >
          <RotateCcw size={14} />
        </button>

        <button
          type="button"
          className="sq-btn sq-btn--primary"
          onClick={onNext}
          disabled={isLast && !hasNextLesson}
          style={{ flex: 1 }}
        >
          <span>{isLast && hasNextLesson ? t('common:stepCard.nextLesson') : t('common:stepCard.next')}</span>
          <ArrowRight size={15} />
        </button>
      </div>
    </motion.section>
  );
}
