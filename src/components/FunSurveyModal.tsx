import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Trophy, X } from 'lucide-react';
import { computeSurveyVerdict } from '../lib/content';
import type { SurveyPayload, TaskItem } from '../types/lootlane';
import { CelebrationBurst } from './CelebrationBurst';

interface FunSurveyModalProps {
  task: (TaskItem & { survey: SurveyPayload }) | null;
  pointsUnit: string;
  onComplete: (task: TaskItem) => boolean;
  getCooldownRemainingMs: (taskId: string) => number;
  onClose: () => void;
}

function formatCooldown(ms: number): string {
  const totalMinutes = Math.max(1, Math.ceil(ms / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  return `${minutes}m`;
}

export function FunSurveyModal({
  task,
  pointsUnit,
  onComplete,
  getCooldownRemainingMs,
  onClose,
}: FunSurveyModalProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [awardedNow, setAwardedNow] = useState(false);
  const evaluatedTaskRef = useRef<string | null>(null);

  useEffect(() => {
    setStepIndex(0);
    setAnswers({});
    setAwardedNow(false);
    evaluatedTaskRef.current = null;
  }, [task?.id]);

  useEffect(() => {
    if (!task) return;
    if (
      stepIndex >= task.survey.questions.length &&
      evaluatedTaskRef.current !== task.id
    ) {
      evaluatedTaskRef.current = task.id;
      setAwardedNow(onComplete(task));
    }
  }, [task, stepIndex, onComplete]);

  useEffect(() => {
    if (!task) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [task, onClose]);

  const verdict = useMemo(() => {
    if (!task) return null;
    return computeSurveyVerdict(task.survey, answers);
  }, [task, answers]);

  if (!task) return null;

  const { survey } = task;
  const totalQuestions = survey.questions.length;
  const showingResult = stepIndex >= totalQuestions;
  const currentQuestion = !showingResult ? survey.questions[stepIndex] : null;
  const currentChoiceId = currentQuestion ? answers[currentQuestion.id] : undefined;
  const currentOption = currentQuestion?.options.find((o) => o.id === currentChoiceId) ?? null;

  const cooldownMs =
    !awardedNow && task && showingResult ? getCooldownRemainingMs(task.id) : 0;
  const answeredCount = Object.keys(answers).length;
  const progressPct = Math.round(
    ((showingResult ? totalQuestions : stepIndex) / Math.max(totalQuestions, 1)) * 100,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fun-survey-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-pop-in liquid-glass-surface relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#E9E0DC]/10 bg-[#141214]/65 px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#A99E9E]">
              <span className="font-medium text-[#D69A85]">
                {survey.shortTag} · {survey.badgeLabel}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{task.estimatedMinutes} min</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-[#E9E0DC]">
                +{task.rewardPoints} {pointsUnit}
              </span>
            </div>
            <h2
              id="fun-survey-title"
              className="font-display mt-1 text-lg sm:text-xl font-bold text-[#E9E0DC]"
            >
              {task.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="liquid-glass-ghost flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#A99E9E] hover:text-[#E9E0DC]"
            aria-label="Close survey"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-6 pt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs text-[#A99E9E]">
            <span>
              {showingResult
                ? 'All questions answered'
                : `Question ${stepIndex + 1} of ${totalQuestions}`}
            </span>
            <span className="font-mono-tabular text-[#D69A85]">
              {answeredCount}/{totalQuestions} picked
            </span>
          </div>
          <progress
            value={progressPct}
            max={100}
            className="h-1.5 w-full overflow-hidden rounded-full bg-[#141214] accent-[#98434B]"
          />
        </div>

        <div className="p-6">
          {currentQuestion && (
            <div className="space-y-4">
              <p className="font-display text-base sm:text-lg font-semibold leading-snug text-[#E9E0DC]">
                {currentQuestion.prompt}
              </p>

              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const selected = currentChoiceId === opt.id;
                  return (
                    <button
                      key={`${currentQuestion.id}-${opt.id}`}
                      type="button"
                      style={{ '--stagger-i': idx } as React.CSSProperties}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt.id }))
                      }
                      className={`motion-press motion-stagger w-full rounded-xl border px-4 py-3 text-left text-sm transition-colors ${
                        selected
                          ? 'border-[#D69A85] bg-[#49232B]/70 text-[#E9E0DC]'
                          : 'border-[#E9E0DC]/10 bg-[#141214]/65 text-[#E9E0DC]/90 hover:border-[#98434B]/70 hover:bg-[#1D191B]'
                      }`}
                    >
                      <span className="flex items-center justify-between gap-3">
                        <span className="font-medium">{opt.label}</span>
                        {selected && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D69A85]" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {currentOption && (
                <p className="reveal-slot rounded-xl border border-[#D69A85]/35 bg-[#49232B]/35 px-4 py-2.5 text-xs text-[#E9E0DC]">
                  <span className="font-semibold text-[#D69A85]">Reaction: </span>
                  {currentOption.reaction}
                </p>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  disabled={stepIndex === 0}
                  onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                  className="liquid-glass-ghost inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-[#E9E0DC] disabled:opacity-35 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  disabled={!currentChoiceId}
                  onClick={() => setStepIndex((prev) => Math.min(totalQuestions, prev + 1))}
                  className="liquid-glass-btn inline-flex items-center gap-1.5 rounded-lg px-5 py-2 text-xs font-semibold text-[#E9E0DC] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  <span>
                    {stepIndex === totalQuestions - 1 ? 'See My Verdict' : 'Next Question'}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {showingResult && verdict && (
            <div className="space-y-4">
              <div className="reveal-slot relative burgundy-card-warm rounded-xl border border-[#D69A85]/40 p-5 text-center">
                <CelebrationBurst triggerKey={`${task.id}-${verdict.vibe}`} />
                <span className="trophy-pop mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#98434B]/40 text-[#D69A85]">
                  <Trophy className="h-6 w-6" />
                </span>
                <p className="mt-2.5 text-xs font-medium text-[#D69A85]">Your Gamer Verdict</p>
                <h3 className="font-display mt-1 text-xl font-bold text-[#E9E0DC]">
                  {verdict.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#E9E0DC]/80">
                  {verdict.tagline}
                </p>
              </div>

              <div className="divide-y divide-[#E9E0DC]/8 border-y border-[#E9E0DC]/8 text-xs">
                {survey.questions.map((q, idx) => {
                  const chosen = q.options.find((o) => o.id === answers[q.id]);
                  return (
                    <div key={q.id} className="flex items-start justify-between gap-4 py-2">
                      <span className="font-mono-tabular text-[#A99E9E]">Q{idx + 1}</span>
                      <span className="text-right font-medium text-[#E9E0DC]">
                        {chosen?.label ?? '—'}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-[#E9E0DC]/10 bg-[#141214]/70 px-4 py-3 text-xs leading-relaxed text-[#A99E9E]">
                {awardedNow ? (
                  <>
                    <span className="font-mono-tabular font-semibold text-emerald-400">
                      +{task.rewardPoints} {pointsUnit}
                    </span>{' '}
                    added to your balance. Your LP balance is saved in this browser.
                  </>
                ) : (
                  <>
                    You already earned{' '}
                    <span className="font-mono-tabular font-semibold text-[#E9E0DC]">
                      +{task.rewardPoints} {pointsUnit}
                    </span>{' '}
                    for this survey.{' '}
                    {cooldownMs > 0
                      ? `This survey refreshes in ${formatCooldown(cooldownMs)}. Then you can do it again for ${pointsUnit}.`
                      : 'Replaying does not add ' + pointsUnit + ' again.'}
                  </>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setStepIndex(0);
                    setAnswers({});
                  }}
                  className="liquid-glass-ghost rounded-lg px-4 py-2 text-xs font-medium text-[#E9E0DC] whitespace-nowrap shrink-0"
                >
                  Replay
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="liquid-glass-btn rounded-lg px-6 py-2 text-xs font-semibold text-[#E9E0DC] whitespace-nowrap shrink-0"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
