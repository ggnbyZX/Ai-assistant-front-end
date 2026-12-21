import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  BookmarkCheck,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Loader2,
  LogIn,
  Printer,
  Sparkles,
} from "lucide-react";
import { postJson } from "../lib/api";
import { GRADES, SUBJECTS, type GradeId, type SubjectId, type TeacherPackage } from "../types";
import { NabijiMascot } from "./NabijiMascot";

interface TeacherStudioWorkspaceProps {
  subject: SubjectId;
  grade: GradeId;
  onSubjectChange: (subject: SubjectId) => void;
  onGradeChange: (grade: GradeId) => void;
  isSignedIn: boolean;
  onSaveMaterial: (pkg: TeacherPackage, topic: string) => Promise<void>;
  onPackageGenerated?: (title: string) => void;
}

export function TeacherStudioWorkspace({
  subject,
  grade,
  onSubjectChange,
  onGradeChange,
  isSignedIn,
  onSaveMaterial,
  onPackageGenerated,
}: TeacherStudioWorkspaceProps) {
  const [topic, setTopic] = useState("");
  const [pkg, setPkg] = useState<TeacherPackage | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedSolutions, setExpandedSolutions] = useState<Record<number, boolean>>({});
  const [savedFlag, setSavedFlag] = useState(false);
  const [copiedFlag, setCopiedFlag] = useState(false);
  const topicInputRef = useRef<HTMLInputElement | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    if (!topic.trim()) {
      setError("ჯერ მიუთითე გაკვეთილის თემა.");
      topicInputRef.current?.focus();
      return;
    }
    setIsLoading(true);
    setError(null);
    setSavedFlag(false);
    setExpandedSolutions({});

    try {
      const generated = await postJson<TeacherPackage>(
        "/api/teacher/studio",
        { subject, grade, topic: topic.trim() },
        "სასწავლო მასალის შექმნა ვერ მოხერხდა."
      );
      setPkg(generated);
      onPackageGenerated?.(generated.worksheetTitle);
    } catch (err) {
      setError(err instanceof Error ? err.message : "სასწავლო მასალის შექმნა ვერ მოხერხდა.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!pkg || savedFlag) return;
    try {
      setError(null);
      await onSaveMaterial(pkg, topic);
      setSavedFlag(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "ბიბლიოთეკაში შენახვა ვერ მოხერხდა.");
    }
  };

  const handleCopyAll = async () => {
    if (!pkg) return;
    const text = [
      pkg.worksheetTitle,
      "",
      "მოკლე კონსპექტი:",
      pkg.conspectus.coreIdea,
      ...pkg.conspectus.keyRules.map((r) => `• ${r}`),
      "",
      "დიფერენცირებული სავარჯიშოები:",
      ...pkg.exercises.map(
        (ex, idx) =>
          `${idx + 1}. [${ex.tier}] ${ex.question}\n   პირველი მინიშნება: ${ex.firstHint}\n   ამოხსნა: ${ex.solutionOutline}`
      ),
      "",
      "ტიპური შეცდომები:",
      ...pkg.commonMistakes.map(
        (m) => `• ${m.mistake} — ${m.whyItHappens} (რჩევა: ${m.teacherTip})`
      ),
    ].join("\n");

    try {
      await navigator.clipboard.writeText(text);
      setCopiedFlag(true);
      setTimeout(() => setCopiedFlag(false), 2000);
    } catch {
      setError("ტექსტის კოპირება ბრაუზერმა შეზღუდა — შეგიძლიათ მონიშნოთ ან ამობეჭდოთ PDF-ად.");
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 sm:space-y-6">
      <section className="no-print bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4 sm:space-y-5">
        <div className="space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            მხარდამჭერი სივრცე · საგნის მასწავლებლებისთვის
          </div>
          <h2 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-50">
            მასწავლებლის სასწავლო სტუდია
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            შექმენი გაკვეთილის მოკლე კონსპექტი, 3 დონეზე დიფერენცირებული სავარჯიშოები და მოსწავლეთა ტიპური შეცდომების გზამკვლევი წამებში.
          </p>
        </div>

        <form onSubmit={handleGenerate} className="grid grid-cols-2 sm:grid-cols-12 gap-3 items-end">
          <div className="col-span-1 sm:col-span-3">
            <label
              htmlFor="teacher-subject"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              საგანი
            </label>
            <select
              id="teacher-subject"
              value={subject}
              onChange={(e) => onSubjectChange(e.target.value as SubjectId)}
              className="w-full min-h-[44px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-base sm:text-sm text-slate-800 dark:text-slate-100"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-1 sm:col-span-2">
            <label
              htmlFor="teacher-grade"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
            >
              კლასი
            </label>
            <select
              id="teacher-grade"
              value={grade}
              onChange={(e) => onGradeChange(e.target.value as GradeId)}
              className="w-full min-h-[44px] bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-base sm:text-sm text-slate-800 dark:text-slate-100"
            >
              {GRADES.map((g) => (
                <option key={g} value={g}>
                  მე-{g}
                </option>
              ))}
            </select>
          </div>

          <div className="col-span-2 sm:col-span-7 flex flex-col sm:flex-row gap-2.5 sm:gap-2">
            <div className="flex-1">
              <label
                htmlFor="teacher-topic"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
              >
                გაკვეთილის თემა
              </label>
              <input
                ref={topicInputRef}
                id="teacher-topic"
                type="text"
                value={topic}
                onChange={(e) => {
                  setTopic(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="მაგ: პითაგორას თეორემა, ომის კანონი, ვეფხისტყაოსანი..."
                className="w-full min-h-[46px] sm:min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="nabiji-press nabiji-shimmer-sweep w-full sm:w-auto min-h-[46px] sm:min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 dark:bg-blue-600 rounded-lg hover:bg-slate-800 dark:hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  მზადდება...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  პაკეტის შექმნა
                </>
              )}
            </button>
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
              <span>ნაბიჯი AI ამზადებს გაკვეთილის სასწავლო პაკეტს</span>
              <span className="inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 nabiji-typing-dot" />
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 nabiji-typing-dot [animation-delay:160ms]" />
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400 nabiji-typing-dot [animation-delay:320ms]" />
              </span>
            </div>
            <p className="text-xs text-blue-700/80 dark:text-blue-300/80">
              მზადდება კონსპექტი, 3 დონის სავარჯიშო და ტიპური შეცდომების ანალიზი...
            </p>
          </div>
        </div>
      )}

      {!pkg && !isLoading && !error && (
        <div className="bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl p-8 text-center space-y-2.5 animate-nabiji-pop">
          <div className="flex justify-center">
            <NabijiMascot mood="idle" size="sm" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            გაკვეთილის პაკეტი ჯერ არ შექმნილა
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
            მიუთითე გაკვეთილის თემა ზემოთ და დააჭირე „პაკეტის შექმნა“-ს — მიიღებ კონსპექტს, 3 დონის სავარჯიშოსა და ტიპური შეცდომების ანალიზს.
          </p>
        </div>
      )}

      {pkg && !isLoading && (
        <div className="space-y-6 animate-nabiji-pop">
          {/* Header & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 text-slate-50 rounded-xl p-5 border border-slate-800">
            <div className="space-y-1">
              <div className="text-xs text-slate-400">
                {SUBJECTS.find((s) => s.id === subject)?.label} · მე-{grade} კლასი
              </div>
              <h3 className="text-lg font-semibold">{pkg.worksheetTitle}</h3>
            </div>
            <div className="no-print grid grid-cols-1 min-[420px]:grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => window.print()}
                className="nabiji-press min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                ამობეჭდვა / PDF
              </button>
              <button
                type="button"
                onClick={handleCopyAll}
                className={`nabiji-press min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  copiedFlag ? "animate-nabiji-pop" : ""
                }`}
              >
                {copiedFlag ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedFlag ? "დაკოპირდა!" : "ტექსტის კოპირება"}
              </button>
              {isSignedIn ? (
                <button
                  type="button"
                  disabled={savedFlag}
                  onClick={handleSave}
                  className="nabiji-press min-[420px]:col-span-2 sm:col-span-1 min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 disabled:bg-emerald-600 text-white rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  {savedFlag ? "შენახულია ბიბლიოთეკაში" : "ბიბლიოთეკაში შენახვა"}
                </button>
              ) : (
                <Link
                  to="/login"
                  className="nabiji-press min-[420px]:col-span-2 sm:col-span-1 min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  შედი შესანახად
                </Link>
              )}
            </div>
          </div>

          {/* 1. Short Conspectus */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              მოკლე კონსპექტი გაკვეთილისთვის
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              {pkg.conspectus.coreIdea}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  მთავარი წესები და პრინციპები
                </div>
                <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                  {pkg.conspectus.keyRules.map((rule, i) => (
                    <li key={i} className="leading-relaxed">
                      • {rule}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
                <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  საკვანძო ფორმულები / ფაქტები
                </div>
                <ul className="space-y-1.5 text-sm font-mono text-slate-800 dark:text-slate-200">
                  {pkg.conspectus.formulaOrDates.map((item, i) => (
                    <li key={i} className="leading-relaxed">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* 2. Differentiated Exercises */}
          <section className="space-y-3">
            <h4 className="text-base font-semibold text-slate-900 dark:text-slate-100 px-1">
              დიფერენცირებული სავარჯიშოები (3 სირთულის დონე)
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {pkg.exercises.map((ex, idx) => {
                const open = Boolean(expandedSolutions[idx]);
                return (
                  <div
                    key={idx}
                    style={{ animationDelay: `${idx * 85}ms` }}
                    className="animate-nabiji-pop nabiji-card-hover bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                        დონე: {ex.tier}
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                        {ex.question}
                      </p>
                      <div className="bg-amber-50/70 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-3 text-xs text-amber-950 dark:text-amber-200">
                        <span className="font-semibold">პირველი მინიშნება მოსწავლისთვის: </span>
                        {ex.firstHint}
                      </div>
                    </div>

                    <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSolutions((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="w-full flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white py-1 cursor-pointer"
                      >
                        <span>{open ? "დამალე ამოხსნის გეგმა" : "ამოხსნის გეგმის ნახვა"}</span>
                        {open ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                      {open && (
                        <p className="animate-nabiji-pop text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950/70 rounded-lg p-3">
                          {ex.solutionOutline}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 3. Typical Mistakes */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              მოსწავლეთა ტიპური შეცდომები და უკუკავშირი
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {pkg.commonMistakes.map((item, idx) => (
                <div
                  key={idx}
                  className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2"
                >
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.mistake}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    <span className="font-medium text-slate-700 dark:text-slate-300">მიზეზი: </span>
                    {item.whyItHappens}
                  </p>
                  <p className="text-xs text-blue-900 dark:text-blue-200 bg-blue-50/70 dark:bg-blue-950/50 rounded-md p-2.5 leading-relaxed">
                    <span className="font-semibold">პედაგოგიური რჩევა: </span>
                    {item.teacherTip}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
