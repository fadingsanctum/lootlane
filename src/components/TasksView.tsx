import { useMemo, useState } from 'react';
import { isSurveyTask, safeImagePath } from '../lib/content';
import type { SurveyPayload, TaskItem } from '../types/lootlane';
import { GameArtwork } from './GameArtwork';

interface TasksViewProps {
  tasks: TaskItem[];
  pointsUnit: string;
  searchQuery: string;
  onPlaySurvey: (task: TaskItem & { survey: SurveyPayload }) => void;
}

export function TasksView({ tasks, pointsUnit, searchQuery, onPlaySurvey }: TasksViewProps) {
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');

  const surveys = useMemo(() => tasks.filter(isSurveyTask), [tasks]);

  const difficulties = useMemo(() => {
    const fromData = Array.from(new Set(surveys.map((s) => s.difficulty)));
    return ['All', ...fromData];
  }, [surveys]);

  const filteredSurveys = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return surveys.filter((task) => {
      const diffOk = selectedDifficulty === 'All' || task.difficulty === selectedDifficulty;
      const qOk =
        !q ||
        task.title.toLowerCase().includes(q) ||
        task.description.toLowerCase().includes(q) ||
        task.sponsorLabel.toLowerCase().includes(q);
      return diffOk && qOk;
    });
  }, [surveys, selectedDifficulty, searchQuery]);

  return (
    <div className="space-y-7 pb-12">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#E9E0DC] text-balance">
          Gaming Surveys
        </h1>
        <p className="mt-1.5 text-sm text-[#A99E9E] max-w-2xl">
          No filler tasks — only {surveys.length} longer, high-value interactive surveys (350–550{' '}
          {pointsUnit} each) so finishing just 1 or 2 gets you to a reward fast.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#1D191B] p-1 border border-[#E9E0DC]/8">
        {difficulties.map((diff) => (
          <button
            key={diff}
            type="button"
            onClick={() => setSelectedDifficulty(diff)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              selectedDifficulty === diff
                ? 'liquid-glass-nav-active text-[#E9E0DC]'
                : 'text-[#A99E9E] hover:text-[#E9E0DC]'
            }`}
          >
            {diff}
          </button>
        ))}
      </div>

      {filteredSurveys.length === 0 ? (
        <div className="burgundy-panel rounded-2xl p-10 text-center text-sm text-[#A99E9E]">
          No surveys match the current filter or search query.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {filteredSurveys.map((task, idx) => (
            <article
              key={task.id}
              style={{ '--stagger-i': Math.min(idx, 8) } as React.CSSProperties}
              className="motion-stagger card-tilt-lift burgundy-panel flex flex-col justify-between overflow-hidden rounded-2xl"
            >
              <div>
                <div className="relative aspect-[16/9] max-h-48 w-full overflow-hidden">
                  <GameArtwork imagePath={safeImagePath(task.imagePath)} title={task.title} />
                  <div className="drawer-media-fade absolute inset-0" />
                </div>

                <div className="p-5">
                  <p className="text-xs text-[#D69A85]">
                    {task.difficulty} · {task.survey.questions.length} questions ·{' '}
                    {task.sponsorLabel}
                  </p>
                  <h2 className="font-display mt-1.5 text-lg font-bold text-[#E9E0DC]">
                    {task.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#E9E0DC]/80">
                    {task.description}
                  </p>

                  <p className="mt-3 text-xs text-[#A99E9E]">
                    {task.estimatedMinutes} min · {task.frequency} · {task.regionEligibility}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-t border-[#E9E0DC]/8 px-5 py-4">
                <span className="font-mono-tabular text-base font-bold text-[#E9E0DC]">
                  +{task.rewardPoints} {pointsUnit}
                </span>

                <button
                  type="button"
                  onClick={() => onPlaySurvey(task)}
                  className="liquid-glass-btn rounded-lg px-4 py-2 text-xs font-semibold text-[#E9E0DC] whitespace-nowrap shrink-0"
                >
                  {task.ctaLabel || 'Start Survey'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
