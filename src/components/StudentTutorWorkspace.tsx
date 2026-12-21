import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Camera,
  Check,
  CheckCircle2,
  Compass,
  HelpCircle,
  ImageIcon,
  Lightbulb,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  ThumbsUp,
  X,
} from "lucide-react";
import {
  GRADES,
  SUBJECTS,
  type ConversationTurn,
  type GradeId,
  type LearningSessionRecord,
  type SubjectId,
  type TutorApiResponse,
  type TutorLoadingAction,
} from "../types";
import { InteractiveGraphCard } from "./InteractiveGraphCard";
import { BrainTeaserWidget } from "./BrainTeaserWidget";
import { NabijiMascot } from "./NabijiMascot";

interface StudentTutorWorkspaceProps {
  subject: SubjectId;
  grade: GradeId;
  onSubjectChange: (subject: SubjectId) => void;
  onGradeChange: (grade: GradeId) => void;
  activeSessionId: string | null;
  problemText: string;
  turns: ConversationTurn[];
  hintLevel: number;
  attemptsCount: number;
  status: "idle" | "in_progress" | "solved";
  recentSessions: LearningSessionRecord[];
  onStartProblem: (
    problem: string,
    imagePayload?: { base64: string; mimeType: string; previewUrl: string }
  ) => Promise<void>;
  onRequestNextHint: () => Promise<void>;
  onCheckAttempt: (attempt: string) => Promise<boolean>;
  onRequestFullExplanation: () => Promise<void>;
  onResetSession: () => void;
  onOpenQuizForProblem: (problem: string) => void;
  onResumeSession: (session: LearningSessionRecord) => Promise<void>;
  loadingAction: TutorLoadingAction;
  errorMessage: string | null;
}

export function StudentTutorWorkspace({
  subject,
  grade,
  onSubjectChange,
  onGradeChange,
  problemText,
  turns,
  hintLevel,
  attemptsCount,
  status,
  recentSessions,
  onStartProblem,
  onRequestNextHint,
  onCheckAttempt,
  onRequestFullExplanation,
  onResetSession,
  onOpenQuizForProblem,
  onResumeSession,
  loadingAction,
  errorMessage,
}: StudentTutorWorkspaceProps) {
  const [draftProblem, setDraftProblem] = useState(
    problemText || "როგორ ამოვხსნა x² - 5x + 6 = 0?"
  );
  const [attemptInput, setAttemptInput] = useState("");
  const [inlineWarning, setInlineWarning] = useState<string | null>(null);
  const [confirmFullExplain, setConfirmFullExplain] = useState(false);
  const [turnReactions, setTurnReactions] = useState<Record<string, "understood" | "aha">>({});
  const [attachedImage, setAttachedImage] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
    fileName: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const problemInputRef = useRef<HTMLTextAreaElement | null>(null);
  const attemptInputRef = useRef<HTMLInputElement | null>(null);

  const isBusy = loadingAction !== null;
  const activeSubject = SUBJECTS.find((s) => s.id === subject) || SUBJECTS[0];

  const hasStarted = turns.length > 0;
  const hasAiTurn = turns.some((t) => t.sender === "ai");
  const hasAttempted = attemptsCount > 0 || status === "solved";
  const hasFullExplanation = turns.some((t) => t.kind === "explanation");

  useEffect(() => {
    setInlineWarning(null);
    setConfirmFullExplain(false);
  }, [problemText, turns.length]);

  const currentStage = !hasStarted
    ? 1
    : status === "solved" || hasFullExplanation
      ? 4
      : attemptsCount > 0
        ? 3
        : 2;

  const latestGraphTurn = [...turns]
    .reverse()
    .find((t) => t.visualGraph && t.visualGraph.enabled && t.visualGraph.kind !== "none");

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      setAttachedImage({
        base64,
        mimeType: file.type,
        previewUrl: result,
        fileName: file.name,
      });
      setInlineWarning(null);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitProblem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    if (!draftProblem.trim() && !attachedImage) {
      setInlineWarning("ჯერ ჩაწერე ამოცანა ან ატვირთე ფოტო.");
      problemInputRef.current?.focus();
      return;
    }
    setInlineWarning(null);
    const textToSend = draftProblem.trim() || "იხილეთ ფოტოზე მოცემული ამოცანა";
    const imgToSend = attachedImage
      ? {
          base64: attachedImage.base64,
          mimeType: attachedImage.mimeType,
          previewUrl: attachedImage.previewUrl,
        }
      : undefined;
    setAttachedImage(null);
    await onStartProblem(textToSend, imgToSend);
  };

  const handleSubmitAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    const val = attemptInput.trim();
    if (!val) {
      setInlineWarning("ჯერ ჩაწერე შენი მცდელობა ან პასუხი ზედა ველში.");
      attemptInputRef.current?.focus();
      return;
    }
    setInlineWarning(null);
    setConfirmFullExplain(false);
    const ok = await onCheckAttempt(val);
    if (ok) {
      setAttemptInput("");
    }
  };

  const handleFullExplainClick = async () => {
    if (isBusy) return;
    if (!hasAttempted && !confirmFullExplain) {
      setConfirmFullExplain(true);
      setInlineWarning(
        "ჯერ სცადე შენი ნაბიჯის ჩაწერა ზედა ველში — ასე უკეთ დაგამახსოვრდება! თუ მაინც სრული გარჩევა გინდა, დააჭირე ღილაკს კიდევ ერთხელ."
      );
      attemptInputRef.current?.focus();
      return;
    }
    setConfirmFullExplain(false);
    setInlineWarning(null);
    await onRequestFullExplanation();
  };

  const handlePickSample = async (sample: string) => {
    setDraftProblem(sample);
    setAttachedImage(null);
    setInlineWarning(null);
    if (!hasStarted && !isBusy) {
      await onStartProblem(sample);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start">
      {/* Left / Primary Interactive Stage (65%) */}
      <div className="lg:col-span-8 space-y-5 sm:space-y-6">
        {/* Subject & Grade Controls */}
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4 sm:space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              {SUBJECTS.map((item) => {
                const active = item.id === subject;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSubjectChange(item.id)}
                    className={`px-3 sm:px-3.5 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 ${
                      active
                        ? "bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-50 shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    }`}
                  >
                    {item.shortLabel}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between sm:justify-start gap-2 shrink-0">
              <label
                htmlFor="grade-select"
                className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap"
              >
                კლასი
              </label>
              <select
                id="grade-select"
                value={grade}
                onChange={(e) => onGradeChange(e.target.value as GradeId)}
                className="flex-1 sm:flex-none bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 sm:py-2 min-h-[42px] sm:min-h-0 text-base sm:text-sm font-medium text-slate-800 dark:text-slate-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    მე-{g} კლასი
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!hasStarted ? (
            <form onSubmit={handleSubmitProblem} className="space-y-4">
              {/* Subject Visual Card */}
              <div
                key={activeSubject.id}
                className="group animate-nabiji-pop grid grid-cols-1 sm:grid-cols-12 gap-4 items-center bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5"
              >
                <div className="sm:col-span-4 aspect-[4/3] rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800">
                  <img
                    src={activeSubject.imageUrl}
                    alt={activeSubject.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="sm:col-span-8 space-y-1.5 px-1">
                  <div className="text-xs font-medium text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{activeSubject.label} · მე-{grade} კლასი</span>
                  </div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    {activeSubject.tagline}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    აკრიფე ამოცანა ან ატვირთე ფოტო რვეულიდან — მიიღებ გააზრებულ პირველ ბიძგს და არა მზა პასუხს.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="problem-input"
                  className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
                >
                  დაწერე ამოცანა ან გაუგებარი საკითხი
                </label>
                <textarea
                  ref={problemInputRef}
                  id="problem-input"
                  rows={3}
                  value={draftProblem}
                  onChange={(e) => {
                    setDraftProblem(e.target.value);
                    if (inlineWarning) setInlineWarning(null);
                  }}
                  placeholder="მაგალითად: როგორ ამოვხსნა x² - 5x + 6 = 0?"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 px-4 py-3 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-600 focus:outline-none transition-colors"
                />
                {inlineWarning && !hasStarted && (
                  <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
                    {inlineWarning}
                  </p>
                )}
              </div>

              {attachedImage && (
                <div className="flex items-center justify-between gap-3 bg-blue-50/70 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={attachedImage.previewUrl}
                      alt="ატვირთული ამოცანა"
                      className="w-12 h-12 rounded-md object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {attachedImage.fileName}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">
                        ფოტო მზადაა AI ანალიზისთვის
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="ფოტოს წაშლა"
                    onClick={() => setAttachedImage(null)}
                    className="p-1.5 text-slate-500 hover:text-red-600 rounded-md cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImagePick}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="nabiji-press w-full sm:w-auto inline-flex items-center justify-center gap-2 px-3.5 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    ფოტოთი ატვირთვა
                  </button>
                  <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400">
                    რვეულიდან ან წიგნიდან
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isBusy}
                  className="nabiji-press nabiji-shimmer-sweep w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 min-h-[46px] sm:min-h-0 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {loadingAction === "start" ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      მზადდება პირველი ნაბიჯი...
                    </>
                  ) : (
                    <>
                      <Compass className="w-4 h-4" />
                      პირველი მინიშნების მიღება
                    </>
                  )}
                </button>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  სწრაფი მაგალითები ({activeSubject.shortLabel}):
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {activeSubject.samples.map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      disabled={isBusy}
                      onClick={() => handlePickSample(sample)}
                      className="group nabiji-press text-left px-3.5 py-3 sm:py-2.5 min-h-[44px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 hover:bg-blue-50/60 dark:hover:bg-blue-950/40 hover:border-blue-300 dark:hover:border-blue-700 text-sm text-slate-700 dark:text-slate-200 flex items-center justify-between gap-3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <span className="line-clamp-2 sm:truncate leading-snug">{sample}</span>
                      <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 group-hover:translate-x-1 transition-all shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="space-y-1 min-w-0">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {activeSubject.label} · მე-{grade} კლასი · მინიშნება {hintLevel}/3
                </div>
                <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-50 break-words">
                  {problemText}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  onResetSession();
                  setAttemptInput("");
                  setInlineWarning(null);
                  setConfirmFullExplain(false);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                ახალი ამოცანა
              </button>
            </div>
          )}
        </section>

        {/* Error banner */}
        {errorMessage && (
          <div className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl p-4 flex items-start gap-3 text-sm text-red-800 dark:text-red-200">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold">შეფერხება</div>
              <p>{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Active Socratic Dialogue Stage */}
        {hasStarted && (
          <section className="space-y-4">
            {turns.map((turn) => {
              if (turn.sender === "student") {
                return (
                  <div key={turn.id} className="flex justify-end animate-nabiji-slide-right">
                    <div className="max-w-[92%] sm:max-w-xl bg-slate-900 dark:bg-slate-800 text-slate-50 rounded-2xl rounded-br-sm px-4 py-3 space-y-2 border border-slate-800 dark:border-slate-700 shadow-sm">
                      <div className="text-xs text-slate-400 flex items-center gap-1.5">
                        {turn.imagePreview && <ImageIcon className="w-3.5 h-3.5 text-blue-400" />}
                        <span>{turn.kind === "problem" ? "შენი კითხვა" : "შენი მცდელობა"}</span>
                      </div>
                      {turn.imagePreview && (
                        <img
                          src={turn.imagePreview}
                          alt="ატვირთული ფოტო"
                          className="max-h-48 rounded-lg object-contain bg-slate-950"
                        />
                      )}
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{turn.text}</p>
                    </div>
                  </div>
                );
              }

              const isExplanation = turn.kind === "explanation";
              const isSolvedFeedback = turn.kind === "feedback" && turn.isCorrect;
              const reaction = turnReactions[turn.id];

              return (
                <div
                  key={turn.id}
                  className={`animate-nabiji-slide-left rounded-2xl p-4 sm:p-5 border space-y-3 shadow-xs ${
                    isSolvedFeedback
                      ? "bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-700"
                      : isExplanation
                        ? "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800"
                        : "bg-blue-50/70 dark:bg-blue-950/35 border-blue-200 dark:border-blue-800/80"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-medium">
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        isSolvedFeedback
                          ? "text-emerald-800 dark:text-emerald-300"
                          : isExplanation
                            ? "text-slate-700 dark:text-slate-200"
                            : "text-blue-800 dark:text-blue-300"
                      }`}
                    >
                      {isSolvedFeedback ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-nabiji-wiggle" />
                      ) : isExplanation ? (
                        <BookOpen className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                      ) : (
                        <Lightbulb className="w-4 h-4 text-blue-600 dark:text-blue-400 animate-pulse" />
                      )}
                      {turn.headline || "ნაბიჯი AI"}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400">
                      {isSolvedFeedback
                        ? "სწორია!"
                        : isExplanation
                          ? "სრული გარჩევა"
                          : "სოკრატული ბიძგი"}
                    </span>
                  </div>

                  {turn.strengths && (
                    <div className="text-sm bg-white/80 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-slate-800 dark:text-slate-200">
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        რა არის სწორი:{" "}
                      </span>
                      {turn.strengths}
                    </div>
                  )}

                  {turn.specificError && (
                    <div className="text-sm bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3.5 py-2.5 text-amber-950 dark:text-amber-200">
                      <span className="font-semibold text-amber-800 dark:text-amber-300">
                        დასაზუსტებელი ნაბიჯი:{" "}
                      </span>
                      {turn.specificError}
                    </div>
                  )}

                  <p className="text-sm sm:text-base text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-wrap">
                    {turn.text}
                  </p>

                  {turn.steps && turn.steps.length > 0 && (
                    <div className="space-y-2.5 pt-2">
                      {turn.steps.map((step, idx) => (
                        <div
                          key={`${turn.id}_step_${idx}`}
                          style={{ animationDelay: `${idx * 80}ms` }}
                          className="animate-nabiji-pop bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-1"
                        >
                          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                            ნაბიჯი {idx + 1}. {step.title}
                          </div>
                          <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                            {step.explanation}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {turn.finalAnswer && (
                    <div className="nabiji-shimmer-sweep animate-nabiji-pop bg-slate-900 dark:bg-slate-950 text-white rounded-lg px-4 py-3 text-sm border border-slate-800">
                      <span className="text-slate-300 font-medium">საბოლოო პასუხი: </span>
                      <span className="font-semibold">{turn.finalAnswer}</span>
                    </div>
                  )}

                  {turn.guidingQuestion && (
                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 text-sm font-medium text-slate-900 dark:text-slate-100 flex items-start gap-2">
                      <HelpCircle className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                      <span>{turn.guidingQuestion}</span>
                    </div>
                  )}

                  {turn.keyTakeaway && (
                    <div className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                      მთავარი გაკვეთილი: {turn.keyTakeaway}
                    </div>
                  )}

                  {/* Quick playful micro-reaction buttons */}
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setTurnReactions((prev) => ({ ...prev, [turn.id]: "understood" }))
                      }
                      className={`nabiji-press inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-full text-xs sm:text-[11px] font-medium cursor-pointer ${
                        reaction === "understood"
                          ? "bg-emerald-600 text-white animate-nabiji-pop"
                          : "bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:border-emerald-400"
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      {reaction === "understood" ? "გასაგებია!" : "გამომადგა"}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTurnReactions((prev) => ({ ...prev, [turn.id]: "aha" }))
                      }
                      className={`nabiji-press inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-2.5 sm:py-1 rounded-full text-xs sm:text-[11px] font-medium cursor-pointer ${
                        reaction === "aha"
                          ? "bg-amber-500 text-white animate-nabiji-wiggle"
                          : "bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 hover:border-amber-400"
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      {reaction === "aha" ? "აჰა, იდეა გაჩნდა!" : "საინტერესო ბიძგია"}
                    </button>
                  </div>
                </div>
              );
            })}

            {/* AI Thinking Indicator */}
            {isBusy && (
              <div className="animate-nabiji-pop nabiji-shimmer-sweep rounded-2xl p-4 sm:p-5 border border-blue-200 dark:border-blue-800/80 bg-blue-50/70 dark:bg-blue-950/35 flex items-center gap-4 text-sm text-blue-900 dark:text-blue-200">
                <NabijiMascot mood="thinking" size="sm" />
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 font-medium">
                    <span>
                      {loadingAction === "start"
                        ? "ნაბიჯი AI ამზადებს პირველ მინიშნებას"
                        : loadingAction === "next_hint"
                          ? "ნაბიჯი AI ამზადებს მომდევნო მინიშნებას"
                          : loadingAction === "check_attempt"
                            ? "მოწმდება შენი მცდელობა"
                            : "მზადდება სრული ნაბიჯ-ნაბიჯ ახსნა"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 nabiji-typing-dot" />
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 nabiji-typing-dot [animation-delay:160ms]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 nabiji-typing-dot [animation-delay:320ms]" />
                    </span>
                  </div>
                  <span className="text-xs text-blue-700/80 dark:text-blue-300/80">
                    სულ რამდენიმე წამი და ერთად გავაგრძელოთ!
                  </span>
                </div>
              </div>
            )}

            {/* Interactive Math/Physics Graph Visualizer when applicable */}
            {latestGraphTurn?.visualGraph && (
              <InteractiveGraphCard
                graph={latestGraphTurn.visualGraph}
                revealRoots={status === "solved" || hasFullExplanation}
              />
            )}

            {/* Student Attempt & Action Deck (shown once initial AI hint has arrived) */}
            {hasAiTurn && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
                {status !== "solved" && !hasFullExplanation && (
                  <form onSubmit={handleSubmitAttempt} className="space-y-3">
                    <label
                      htmlFor="attempt-input"
                      className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
                    >
                      ჩაწერე შენი მცდელობა ან მომდევნო ნაბიჯი
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
                      <input
                        ref={attemptInputRef}
                        id="attempt-input"
                        type="text"
                        value={attemptInput}
                        onChange={(e) => {
                          setAttemptInput(e.target.value);
                          if (inlineWarning) setInlineWarning(null);
                          if (confirmFullExplain) setConfirmFullExplain(false);
                        }}
                        placeholder="მაგ: რიცხვებია 2 და 3, ან x = 2, x = 3..."
                        className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 px-4 py-3 sm:py-2.5 min-h-[46px] sm:min-h-0 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="nabiji-press w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 min-h-[46px] sm:min-h-0 text-sm font-semibold text-white bg-amber-600 rounded-lg hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {loadingAction === "check_attempt" ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            მოწმდება...
                          </>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            შევამოწმოთ პასუხი
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}

                {inlineWarning && (
                  <p className="animate-nabiji-shake text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg px-3.5 py-2.5">
                    {inlineWarning}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 pt-1">
                  <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
                    {status !== "solved" && !hasFullExplanation && hintLevel < 3 && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setInlineWarning(null);
                          setConfirmFullExplain(false);
                          void onRequestNextHint();
                        }}
                        className="nabiji-press w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-medium text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {loadingAction === "next_hint" ? (
                          <Loader2 className="w-4 h-4 animate-spin text-amber-600 dark:text-amber-400" />
                        ) : (
                          <Lightbulb className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        )}
                        {loadingAction === "next_hint"
                          ? "მზადდება მინიშნება..."
                          : `მომეცი მე-${hintLevel + 1} მინიშნება`}
                      </button>
                    )}

                    {status !== "solved" && !hasFullExplanation && hintLevel >= 3 && (
                      <span className="text-xs text-slate-500 dark:text-slate-400 px-2 py-1 text-center sm:text-left">
                        3/3 მინიშნება გახსნილია
                      </span>
                    )}

                    {!hasFullExplanation && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={handleFullExplainClick}
                        title={
                          hasAttempted
                            ? "სრული ნაბიჯ-ნაბიჯ ახსნის ნახვა"
                            : "ჯერ სცადე შენი ნაბიჯის ჩაწერა"
                        }
                        className={`nabiji-press w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-medium rounded-lg transition-colors text-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          confirmFullExplain
                            ? "text-amber-900 dark:text-amber-100 bg-amber-100 dark:bg-amber-900/50 border border-amber-300 dark:border-amber-700 hover:bg-amber-200/80"
                            : "text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                        }`}
                      >
                        {loadingAction === "full_explanation" ? (
                          <Loader2 className="w-4 h-4 animate-spin text-slate-500 dark:text-slate-400 shrink-0" />
                        ) : (
                          <BookOpen className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                        )}
                        {loadingAction === "full_explanation"
                          ? "მზადდება სრული ახსნა..."
                          : hasAttempted
                            ? "სრული ახსნის ნახვა"
                            : confirmFullExplain
                              ? "დადასტურება: სრული ახსნა"
                              : "სრული ახსნა"}
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenQuizForProblem(problemText)}
                    className="nabiji-press w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 min-h-[44px] sm:min-h-0 text-sm font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    სწრაფი ქვიზი ამ თემაზე
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Right / Concept & Step Tracker Deck (35%) */}
      <aside className="lg:col-span-4 space-y-6">
        {/* 4-Stage Socratic Journey */}
        <div className="bg-slate-900 dark:bg-slate-900 border border-slate-800 text-slate-50 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="space-y-1">
              <div className="text-xs text-slate-400">სწავლების პროცესი</div>
              <h3 className="text-base font-semibold">ნაბიჯ-ნაბიჯ მეთოდი</h3>
            </div>
            <span className="text-xs font-semibold text-blue-400 tabular-nums">
              {Math.round((currentStage / 4) * 100)}%
            </span>
          </div>

          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-500 via-cyan-400 to-emerald-400 transition-all duration-500 ease-out"
              style={{ width: `${Math.round((currentStage / 4) * 100)}%` }}
            />
          </div>

          <ol className="space-y-3">
            {[
              { step: 1, title: "კითხვის შეყვანა", desc: "საგნისა და ამოცანის არჩევა" },
              { step: 2, title: "პირველი მინიშნება", desc: "საწყისი ბიძგი მზა პასუხის გარეშე" },
              { step: 3, title: "მცდელობა და ანალიზი", desc: "შენი ნაბიჯის შემოწმება" },
              { step: 4, title: "სწრაფი ქვიზი", desc: "თვითშემოწმება ახალი ამოცანით" },
            ].map((item) => {
              const done = currentStage > item.step;
              const active = currentStage === item.step;
              return (
                <li
                  key={item.step}
                  className={`flex items-start gap-3 rounded-lg p-2.5 transition-all duration-300 ${
                    active ? "bg-slate-800/90 translate-x-0.5" : ""
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-md text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums transition-all duration-300 ${
                      done
                        ? "bg-emerald-500 text-slate-950 animate-nabiji-pop"
                        : active
                          ? "bg-blue-500 text-white animate-nabiji-pulse-ring"
                          : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : item.step}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-100">{item.title}</div>
                    <div className="text-xs text-slate-400">{item.desc}</div>
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="pt-3 border-t border-slate-800 grid grid-cols-3 gap-2 text-center">
            <div className="bg-slate-800/70 rounded-lg p-2 sm:p-2.5 min-w-0">
              <div className="text-base sm:text-lg font-semibold tabular-nums">{hasStarted ? hintLevel : 0}/3</div>
              <div className="text-[11px] text-slate-400 truncate">მინიშნება</div>
            </div>
            <div className="bg-slate-800/70 rounded-lg p-2 sm:p-2.5 min-w-0">
              <div className="text-base sm:text-lg font-semibold tabular-nums">{attemptsCount}</div>
              <div className="text-[11px] text-slate-400 truncate">მცდელობა</div>
            </div>
            <div className="bg-slate-800/70 rounded-lg p-2 sm:p-2.5 min-w-0">
              <div className="text-xs sm:text-sm font-semibold pt-1 truncate">
                {status === "solved" ? "ამოხსნილია" : hasStarted ? "პროცესშია" : "მზადაა"}
              </div>
              <div className="text-[11px] text-slate-400 truncate">სტატუსი</div>
            </div>
          </div>
        </div>

        {/* Fun 10-second Brain Teaser Break */}
        <BrainTeaserWidget subject={subject} grade={grade} />

        {/* Recent Saved Sessions */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">ბოლო ამოცანები</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {recentSessions.length}
            </span>
          </div>

          {recentSessions.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              აქ გამოჩნდება შენი ამოხსნილი და მიმდინარე ამოცანები, რომ მარტივად დაუბრუნდე ნებისმიერ დროს.
            </p>
          ) : (
            <div className="space-y-2">
              {recentSessions.slice(0, 5).map((sess) => {
                const subjLabel = SUBJECTS.find((s) => s.id === sess.subject)?.shortLabel || sess.subject;
                return (
                  <button
                    key={sess.id}
                    type="button"
                    onClick={() => onResumeSession(sess)}
                    className="w-full text-left p-3 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors space-y-1 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        {subjLabel} · მე-{sess.grade} კლასი
                      </span>
                      <span
                        className={
                          sess.status === "solved"
                            ? "text-emerald-700 dark:text-emerald-400 font-medium"
                            : ""
                        }
                      >
                        {sess.status === "solved" ? "დასრულებული" : "მიმდინარე"}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                      {sess.problemText}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

export type { TutorApiResponse };
