import { useState } from "react";
import { Coffee, Eye, Lightbulb, Sparkles, X } from "lucide-react";
import { postJson } from "../lib/api";
import type { BrainTeaserData, GradeId, SubjectId } from "../types";
import { NabijiMascot } from "./NabijiMascot";

interface BrainTeaserWidgetProps {
  subject: SubjectId;
  grade: GradeId;
}

export function BrainTeaserWidget({ subject, grade }: BrainTeaserWidgetProps) {
  const [teaser, setTeaser] = useState<BrainTeaserData | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [likedAnswer, setLikedAnswer] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleOpenTeaser = async () => {
    if (isLoading) return;
    setIsOpen(true);
    setIsLoading(true);
    setShowHint(false);
    setShowAnswer(false);
    setLikedAnswer(false);
    setError(null);

    try {
      const data = await postJson<BrainTeaserData>(
        "/api/fun/teaser",
        { subject, grade },
        "ვერ ჩაიტვირთა."
      );
      setTeaser(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "შეცდომა გამოცანის ჩატვირთვისას.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <div className="nabiji-card-hover bg-gradient-to-br from-amber-50/90 to-orange-50/60 dark:from-amber-950/40 dark:to-orange-950/20 border border-amber-200 dark:border-amber-800/70 rounded-xl p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0 animate-nabiji-float">
            <Coffee className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <span>10-წამიანი ტვინის გახურება</span>
              <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              დაიღალე ამოცანებით? სცადე მოკლე სახალისო გამოცანა გონების გასახალისებლად!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenTeaser}
          className="nabiji-press nabiji-shimmer-sweep w-full px-3.5 py-2 text-xs font-semibold text-amber-950 dark:text-amber-100 bg-amber-200/90 dark:bg-amber-800/70 hover:bg-amber-300/90 dark:hover:bg-amber-700/80 rounded-lg cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Sparkles className="w-3.5 h-3.5" />
          სახალისო გამოცანის გახსნა
        </button>
      </div>

      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-w-md w-full max-h-[90dvh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xl animate-nabiji-pop"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 dark:text-amber-400">
                <Sparkles className="w-3.5 h-3.5" />
                სახალისო შესვენება · ტვინის გახურება
              </span>
              <button
                type="button"
                aria-label="დახურვა"
                onClick={() => setIsOpen(false)}
                className="p-2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isLoading ? (
              <div className="py-8 flex flex-col items-center justify-center gap-3 text-sm text-slate-600 dark:text-slate-300">
                <NabijiMascot mood="thinking" size="md" />
                <div className="flex items-center gap-2 font-medium">
                  <span>ვამზადებ სახალისო გამოცანას</span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 nabiji-typing-dot" />
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 nabiji-typing-dot [animation-delay:160ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 nabiji-typing-dot [animation-delay:320ms]" />
                  </span>
                </div>
              </div>
            ) : error ? (
              <div className="space-y-3 animate-nabiji-shake">
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                <button
                  type="button"
                  onClick={handleOpenTeaser}
                  className="nabiji-press px-3.5 py-2 text-xs font-semibold text-amber-950 dark:text-amber-100 bg-amber-200/80 dark:bg-amber-800/60 hover:bg-amber-300/80 rounded-lg cursor-pointer"
                >
                  ხელახლა ცდა
                </button>
              </div>
            ) : (
              teaser && (
                <div className="space-y-4 animate-nabiji-pop">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-slate-50">{teaser.title}</h3>
                  <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
                    {teaser.riddle}
                  </p>

                  {showHint && (
                    <div className="animate-nabiji-pop bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-3 text-xs text-amber-950 dark:text-amber-200">
                      <span className="font-semibold">მინიშნება: </span>
                      {teaser.hint}
                    </div>
                  )}

                  {showAnswer && (
                    <div className="animate-nabiji-pop bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                          პასუხი: {teaser.answer}
                        </div>
                        <NabijiMascot mood="cheering" size="sm" />
                      </div>
                      <p className="text-xs text-emerald-800 dark:text-emerald-300 leading-relaxed">
                        {teaser.funFact}
                      </p>
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setLikedAnswer(true)}
                          className={`nabiji-press inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                            likedAnswer
                              ? "bg-emerald-600 text-white animate-nabiji-wiggle"
                              : "bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-200"
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          {likedAnswer ? "მაგარი იყო!" : "გამოვიცანი / მომეწონა!"}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex items-center gap-2">
                      {!showHint && !showAnswer && (
                        <button
                          type="button"
                          onClick={() => setShowHint(true)}
                          className="nabiji-press inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-900/50 rounded-lg cursor-pointer"
                        >
                          <Lightbulb className="w-3.5 h-3.5" />
                          მინიშნება
                        </button>
                      )}
                      {!showAnswer && (
                        <button
                          type="button"
                          onClick={() => setShowAnswer(true)}
                          className="nabiji-press inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          პასუხის ნახვა
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={handleOpenTeaser}
                      className="nabiji-press px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer disabled:opacity-50"
                    >
                      სხვა გამოცანა
                    </button>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </>
  );
}
