import { useEffect, useRef, useState } from "react";
import { CheckCircle2, HelpCircle, Lightbulb, Loader2, RefreshCw, Sparkles, XCircle } from "lucide-react";
import { postJson } from "../lib/api";
import { GRADES, SUBJECTS, type GradeId, type QuizData, type SubjectId } from "../types";
import { NabijiMascot } from "./NabijiMascot";

interface QuickQuizWorkspaceProps {
  subject: SubjectId;
  grade: GradeId;
  initialTopic: string;
  onSubjectChange: (subject: SubjectId) => void;
  onGradeChange: (grade: GradeId) => void;
  onQuizCompleted: (payload: {
    subject: SubjectId;
    grade: GradeId;
    quizTitle: string;
    score: number;
    totalQuestions: number;
  }) => Promise<void>;
}

export function QuickQuizWorkspace({
  subject,
  grade,
  initialTopic,
  onSubjectChange,
  onGradeChange,
  onQuizCompleted,
}: QuickQuizWorkspaceProps) {
  const [topic, setTopic] = useState(initialTopic || "");
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [revealedHints, setRevealedHints] = useState<Record<number, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const topicInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialTopic) {
      setTopic(initialTopic);
    }
  }, [initialTopic]);

  const handleGenerateQuiz = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading) return;
    if (!topic.trim()) {
      setError("ჯერ შეიყვანე ქვიზის თემა ან ამოცანა.");
      topicInputRef.current?.focus();
      return;
    }
    setIsLoading(true);
    setError(null);
    setSubmitted(false);
    setSelectedAnswers({});
    setRevealedHints({});

    try {
      const data = await postJson<QuizData>(
        "/api/quiz/generate",
        { subject, grade, topic: topic.trim() },
        "ქვიზის შექმნა ვერ მოხერხდა."
      );
      setQuiz(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ქვიზის შექმნა ვერ მოხერხდა.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectOption = (qIndex: number, optIndex: number) => {
    if (submitted) return;
    setError(null);
    setSelectedAnswers((prev) => ({ ...prev, [qIndex]: optIndex }));
  };

  const handleFinishQuiz = async () => {
    if (!quiz || submitted) return;
    if (Object.keys(selectedAnswers).length < quiz.questions.length) {
      setError("გთხოვთ მონიშნოთ პასუხი ყველა კითხვაზე შედეგის შესამოწმებლად.");
      return;
    }
    setError(null);
    setSubmitted(true);
    const score = quiz.questions.reduce((acc, q, idx) => {
      return acc + (selectedAnswers[idx] === q.correctIndex ? 1 : 0);
    }, 0);
    await onQuizCompleted({
      subject,
      grade,
      quizTitle: quiz.quizTitle,
      score,
      totalQuestions: quiz.questions.length,
    });
  };

  const totalQuestions = quiz?.questions.length ?? 0;
  const answeredCount = Object.keys(selectedAnswers).length;
  const finalScore = quiz
    ? quiz.questions.reduce((acc, q, idx) => acc + (selectedAnswers[idx] === q.correctIndex ? 1 : 0), 0)
    : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            თვითშემოწმება · დიაგნოსტიკური სავარჯიშო
          </div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
            სწრაფი ქვიზი ცოდნის გასამყარებლად
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            შეამოწმე, რამდენად გაიაზრე მასალა. თითოეულ კითხვას ახლავს მინიშნება, თუ ფიქრისას ბიძგი დაგჭირდება.
          </p>
        </div>

        <form onSubmit={handleGenerateQuiz} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-3">
              <label
                htmlFor="quiz-subject"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                საგანი
              </label>
              <select
                id="quiz-subject"
                value={subject}
                onChange={(e) => onSubjectChange(e.target.value as SubjectId)}
                className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="quiz-grade"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                კლასი
              </label>
              <select
                id="quiz-grade"
                value={grade}
                onChange={(e) => onGradeChange(e.target.value as GradeId)}
                className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-sm text-slate-800 dark:text-slate-100"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    მე-{g}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-7">
              <label
                htmlFor="quiz-topic"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                თემა ან ამოცანა
              </label>
              <div className="flex gap-2">
                <input
                  ref={topicInputRef}
                  id="quiz-topic"
                  type="text"
                  value={topic}
                  onChange={(e) => {
                    setTopic(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="მაგ: კვადრატული განტოლება, ნიუტონის მეორე კანონი..."
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isLoading}
                  className="nabiji-press nabiji-shimmer-sweep inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      გენერირდება...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4" />
                      ქვიზის შექმნა
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      </section>

      {error && (
        <div className="animate-nabiji-shake bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl p-4 text-sm text-red-800 dark:text-red-200">
          {error}
        </div>
      )}

      {isLoading && (
        <div className="animate-nabiji-pop nabiji-shimmer-sweep bg-blue-50/70 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800 rounded-xl p-6 flex items-center gap-4">
          <NabijiMascot mood="thinking" size="md" />
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-950 dark:text-blue-100">
              <span>ნაბიჯი AI ადგენს დიაგნოსტიკურ კითხვებს</span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 nabiji-typing-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 nabiji-typing-dot [animation-delay:160ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 nabiji-typing-dot [animation-delay:320ms]" />
              </span>
            </div>
            <p className="text-xs text-blue-700/80 dark:text-blue-300/80">
              თითოეულ კითხვას მოჰყვება მინიშნება და დეტალური განმარტება.
            </p>
          </div>
        </div>
      )}

      {!quiz && !isLoading && !error && (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 text-center space-y-2.5 animate-nabiji-pop">
          <div className="flex justify-center">
            <NabijiMascot mood="idle" size="sm" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            ქვიზი ჯერ არ შექმნილა
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            აირჩიე საგანი, კლასი, ჩაწერე სასურველი თემა ზედა ველში და დააჭირე „ქვიზის შექმნა“-ს — მიიღებ 3 დიაგნოსტიკურ კითხვას მინიშნებებით.
          </p>
        </div>
      )}

      {quiz && !isLoading && (
        <section className="space-y-4">
          <div className="space-y-2 px-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>{quiz.quizTitle}</span>
              </h3>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                {submitted
                  ? `შედეგი: ${finalScore} / ${totalQuestions}`
                  : `მონიშნულია ${answeredCount} / ${totalQuestions}`}
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ease-out ${
                  submitted
                    ? "bg-emerald-500"
                    : "bg-gradient-to-r from-blue-500 to-cyan-400"
                }`}
                style={{
                  width: `${totalQuestions > 0 ? Math.round(((submitted ? totalQuestions : answeredCount) / totalQuestions) * 100) : 0}%`,
                }}
              />
            </div>
          </div>

          {quiz.questions.map((q, qIdx) => {
            const chosen = selectedAnswers[qIdx];
            const isRight = chosen === q.correctIndex;
            const hintOpen = Boolean(revealedHints[qIdx]);

            return (
              <div
                key={q.id || qIdx}
                style={{ animationDelay: `${qIdx * 90}ms` }}
                className="animate-nabiji-pop nabiji-card-hover bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <h4 className="text-base font-medium text-slate-900 dark:text-slate-50 leading-relaxed">
                    <span className="text-slate-400 mr-2 tabular-nums">{qIdx + 1}.</span>
                    {q.question}
                  </h4>
                  {!submitted && (
                    <button
                      type="button"
                      onClick={() => setRevealedHints((prev) => ({ ...prev, [qIdx]: !prev[qIdx] }))}
                      className="nabiji-press inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/50 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Lightbulb className="w-3.5 h-3.5" />
                      {hintOpen ? "დამალე მინიშნება" : "მინიშნება"}
                    </button>
                  )}
                </div>

                {hintOpen && !submitted && (
                  <div className="animate-nabiji-pop bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-3 text-sm text-amber-950 dark:text-amber-200 flex items-start gap-2">
                    <HelpCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                    <span>{q.hint}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = chosen === optIdx;
                    const isCorrectOption = q.correctIndex === optIdx;

                    let stateClasses =
                      "border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100";
                    let animClass = "";
                    if (submitted) {
                      if (isCorrectOption) {
                        stateClasses =
                          "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 font-medium";
                        animClass = "animate-nabiji-pop";
                      } else if (isSelected && !isCorrectOption) {
                        stateClasses =
                          "border-red-400 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200";
                        animClass = "animate-nabiji-shake";
                      } else {
                        stateClasses =
                          "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-500 dark:text-slate-400";
                      }
                    } else if (isSelected) {
                      stateClasses =
                        "border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-950 dark:text-blue-100 font-medium shadow-xs";
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={submitted}
                        onClick={() => handleSelectOption(qIdx, optIdx)}
                        className={`nabiji-press text-left px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-2 cursor-pointer disabled:cursor-default ${stateClasses} ${animClass}`}
                      >
                        <span>{opt}</span>
                        {submitted && isCorrectOption && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 animate-nabiji-wiggle" />
                        )}
                        {submitted && isSelected && !isCorrectOption && (
                          <XCircle className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {submitted && (
                  <div
                    className={`animate-nabiji-pop rounded-lg px-4 py-3 text-sm ${
                      isRight
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200"
                        : "bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200"
                    }`}
                  >
                    <span className="font-semibold">
                      {isRight ? "სწორია · " : "განმარტება · "}
                    </span>
                    {q.explanation}
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            {!submitted ? (
              <>
                <div className="text-sm text-slate-600 dark:text-slate-300">
                  {answeredCount < totalQuestions
                    ? `უპასუხე ყველა კითხვას შედეგის შესამოწმებლად (${answeredCount}/${totalQuestions})`
                    : "ყველა კითხვა მონიშნულია — შეამოწმე შედეგი!"}
                </div>
                <button
                  type="button"
                  onClick={handleFinishQuiz}
                  className="nabiji-press nabiji-shimmer-sweep px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ქვიზის შემოწმება
                </button>
              </>
            ) : (
              <>
                <div className="space-y-0.5">
                  <div className="text-base font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                    საბოლოო ქულა: {finalScore} / {totalQuestions}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {finalScore === totalQuestions
                      ? "შესანიშნავი შედეგი! თემა სრულად გააზრებულია."
                      : "გადაავლე თვალი განმარტებებს და სცადე ახალი ვარიანტი."}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleGenerateQuiz()}
                  className="nabiji-press inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  ახალი ქვიზის გენერირება
                </button>
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
