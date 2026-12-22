import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import type { SurveyPayload, TaskItem } from '../types/lootlane';

interface QuickSurveyStripProps {
  title: string;
  subtitle: string;
  surveys: Array<TaskItem & { survey: SurveyPayload }>;
  pointsUnit: string;
  onPlaySurvey: (task: TaskItem & { survey: SurveyPayload }) => void;
  onViewAll?: () => void;
}

export function QuickSurveyStrip({
  title,
  subtitle,
  surveys,
  pointsUnit,
  onPlaySurvey,
  onViewAll,
}: QuickSurveyStripProps) {
  if (surveys.length === 0) return null;

  return (
    <section className="burgundy-panel rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#E9E0DC]">{title}</h2>
          <p className="mt-1 text-sm text-[#A99E9E]">{subtitle}</p>
        </div>

        {onViewAll && (
          <button
            type="button"
            onClick={onViewAll}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D69A85] hover:underline whitespace-nowrap shrink-0"
          >
            <span>See all surveys</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {surveys.map((task, idx) => (
          <article
            key={task.id}
            style={{ '--stagger-i': Math.min(idx, 8) } as CSSProperties}
            className="motion-stagger flex flex-col justify-between border-t border-[#E9E0DC]/10 pt-4"
          >
            <div>
              <div className="flex items-center justify-between gap-3 text-xs text-[#A99E9E]">
                <span>
                  {task.survey.shortTag} · {task.difficulty}
                </span>
                <span className="font-mono-tabular font-semibold text-[#D69A85]">
                  +{task.rewardPoints} {pointsUnit}
                </span>
              </div>

              <h3 className="font-display mt-2 text-base font-bold text-[#E9E0DC]">{task.title}</h3>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#A99E9E]">
                {task.description}
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between gap-3 text-xs">
              <span className="font-mono-tabular text-[#A99E9E]">
                {task.survey.questions.length}q · {task.estimatedMinutes} min
              </span>

              <button
                type="button"
                onClick={() => onPlaySurvey(task)}
                className="liquid-glass-ghost motion-press rounded-lg px-3.5 py-2 text-xs font-medium text-[#E9E0DC] whitespace-nowrap shrink-0"
              >
                {task.ctaLabel || 'Play Survey'}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
