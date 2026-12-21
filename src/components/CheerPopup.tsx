import { Award, Sparkles, X } from "lucide-react";
import type { CheerState } from "../types";
import { ConfettiBurst } from "./ConfettiBurst";
import { NabijiMascot } from "./NabijiMascot";

interface CheerPopupProps {
  cheer: CheerState | null;
  onDismiss: () => void;
  onLaunchQuiz?: () => void;
}

export function CheerPopup({ cheer, onDismiss, onLaunchQuiz }: CheerPopupProps) {
  if (!cheer) return null;

  if (cheer.variant === "toast") {
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed mb-safe-nav left-3 right-3 sm:left-auto sm:right-5 z-50 sm:max-w-sm sm:w-full animate-nabiji-pop"
      >
        <div className="bg-slate-900 dark:bg-slate-800 text-slate-50 border border-slate-700/90 rounded-2xl p-4 shadow-xl flex items-center gap-3">
          <NabijiMascot mood="cheering" size="sm" />
          <div className="flex-1 min-w-0 space-y-0.5">
            <div className="text-xs font-semibold text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{cheer.title}</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">{cheer.message}</p>
          </div>
          <button
            type="button"
            aria-label="დახურვა"
            onClick={onDismiss}
            className="p-1 text-slate-400 hover:text-white rounded-md transition-colors cursor-pointer shrink-0 self-start"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <ConfettiBurst key={cheer.id} active />
      <div
        role="dialog"
        aria-modal="true"
        onClick={onDismiss}
        className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="max-w-md w-full max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xl animate-nabiji-pop"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <NabijiMascot mood="celebrating" size="md" />
              {cheer.badgeText && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  {cheer.badgeText}
                </span>
              )}
            </div>
            <button
              type="button"
              aria-label="დახურვა"
              onClick={onDismiss}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-bold text-slate-900 dark:text-slate-50">{cheer.title}</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {cheer.message}
            </p>
          </div>

          {typeof cheer.points === "number" && cheer.points > 0 && (
            <div className="nabiji-shimmer-sweep bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-4 py-3 flex items-center justify-between">
              <span className="text-xs font-medium text-amber-900 dark:text-amber-200">
                მიღებული გამოცდილება
              </span>
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-700 dark:text-amber-300 tabular-nums animate-nabiji-wiggle">
                <Award className="w-4 h-4" />+{cheer.points} ქულა
              </span>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onDismiss}
              className="nabiji-press w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 sm:py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              გაგრძელება
            </button>
            {onLaunchQuiz && (
              <button
                type="button"
                onClick={() => {
                  onDismiss();
                  onLaunchQuiz();
                }}
                className="nabiji-press w-full sm:w-auto min-h-[44px] sm:min-h-0 px-4 py-2.5 sm:py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
              >
                სწრაფი ქვიზით შემოწმება
              </button>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
