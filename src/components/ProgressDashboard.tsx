import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from "lucide-react";
import {
  GRADES,
  SUBJECTS,
  type GradeId,
  type LearningSessionRecord,
  type QuizResultRecord,
  type SubjectId,
  type TeacherMaterialRecord,
  type UserProfile,
} from "../types";
import { NabijiMascot } from "./NabijiMascot";

interface ProgressDashboardProps {
  profile: UserProfile | null;
  sessions: LearningSessionRecord[];
  quizResults: QuizResultRecord[];
  teacherMaterials: TeacherMaterialRecord[];
  isLoadingData?: boolean;
  dataError?: string | null;
  onRetryLoad?: () => Promise<void>;
  onResumeSession: (session: LearningSessionRecord) => Promise<void>;
  onCreateSession: (payload: {
    subject: SubjectId;
    grade: GradeId;
    problemText: string;
    personalNote?: string;
    status?: "in_progress" | "solved";
  }) => Promise<void>;
  onUpdateSession: (
    id: string,
    updates: {
      problemText?: string;
      personalNote?: string;
      status?: "in_progress" | "solved";
    }
  ) => Promise<void>;
  onUpdateMaterial: (
    id: string,
    updates: { worksheetTitle?: string; notes?: string }
  ) => Promise<void>;
  onDeleteRecord: (
    collectionName: "sessions" | "quizResults" | "teacherMaterials",
    id: string
  ) => Promise<void>;
}

export function ProgressDashboard({
  profile,
  sessions,
  quizResults,
  teacherMaterials,
  isLoadingData = false,
  dataError = null,
  onRetryLoad,
  onResumeSession,
  onCreateSession,
  onUpdateSession,
  onUpdateMaterial,
  onDeleteRecord,
}: ProgressDashboardProps) {
  // Filter & search state (Read)
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Create session form state (Create)
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newSubject, setNewSubject] = useState<SubjectId>("math");
  const [newGrade, setNewGrade] = useState<GradeId>(profile?.grade || "9");
  const [newProblem, setNewProblem] = useState("");
  const [newNote, setNewNote] = useState("");
  const [newStatus, setNewStatus] = useState<"in_progress" | "solved">("in_progress");

  // Inline edit state for sessions & teacher materials (Update)
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editProblem, setEditProblem] = useState("");
  const [editNote, setEditNote] = useState("");
  const [editStatus, setEditStatus] = useState<"in_progress" | "solved">("in_progress");

  const [editingMaterialId, setEditingMaterialId] = useState<string | null>(null);
  const [editMatTitle, setEditMatTitle] = useState("");
  const [editMatNotes, setEditMatNotes] = useState("");

  const [actionBusy, setActionBusy] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const solvedCount = sessions.filter((s) => s.status === "solved").length;
  const totalPoints =
    profile?.totalPoints ?? solvedCount * 20 + quizResults.reduce((a, b) => a + b.score * 10, 0);

  const rankInfo =
    totalPoints >= 200
      ? { title: "ცოდნის გენიოსი", nextAt: null, min: 200 }
      : totalPoints >= 100
        ? { title: "ნაბიჯის ოსტატი", nextAt: 200, min: 100 }
        : totalPoints >= 40
          ? { title: "აქტიური მაძიებელი", nextAt: 100, min: 40 }
          : { title: "პირველი მკვლევარი", nextAt: 40, min: 0 };

  const rankPct = rankInfo.nextAt
    ? Math.min(100, Math.round(((totalPoints - rankInfo.min) / (rankInfo.nextAt - rankInfo.min)) * 100))
    : 100;

  const subjectStats = SUBJECTS.map((subj) => {
    const sessCount = sessions.filter((s) => s.subject === subj.id).length;
    const quizCount = quizResults.filter((q) => q.subject === subj.id).length;
    return {
      id: subj.id,
      label: subj.shortLabel,
      total: sessCount + quizCount,
      sessCount,
      quizCount,
    };
  });
  const maxSubjectTotal = Math.max(1, ...subjectStats.map((s) => s.total));

  const filteredSessions = useMemo(() => {
    return sessions.filter((s) => {
      if (subjectFilter !== "all" && s.subject !== subjectFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const matchesText = s.problemText.toLowerCase().includes(q);
        const matchesNote = (s.personalNote || "").toLowerCase().includes(q);
        if (!matchesText && !matchesNote) return false;
      }
      return true;
    });
  }, [sessions, subjectFilter, searchQuery]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actionBusy) return;
    if (newProblem.trim().length < 2) {
      setActionFeedback({ type: "error", text: "გთხოვთ ჩაწეროთ ამოცანა (მინ. 2 სიმბოლო)." });
      return;
    }

    setActionBusy(true);
    setActionFeedback(null);
    try {
      await onCreateSession({
        subject: newSubject,
        grade: newGrade,
        problemText: newProblem.trim(),
        personalNote: newNote.trim(),
        status: newStatus,
      });
      setNewProblem("");
      setNewNote("");
      setNewStatus("in_progress");
      setShowCreateForm(false);
      setActionFeedback({ type: "success", text: "ახალი ჩანაწერი შეინახა MongoDB-ში." });
    } catch (err) {
      setActionFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "ჩანაწერის შექმნა ვერ მოხერხდა.",
      });
    } finally {
      setActionBusy(false);
    }
  };

  const startEditSession = (sess: LearningSessionRecord) => {
    setEditingSessionId(sess.id);
    setEditProblem(sess.problemText);
    setEditNote(sess.personalNote || "");
    setEditStatus(sess.status);
    setActionFeedback(null);
  };

  const saveEditSession = async (id: string) => {
    if (actionBusy) return;
    if (editProblem.trim().length < 2) {
      setActionFeedback({ type: "error", text: "ამოცანის ტექსტი არ უნდა იყოს ცარიელი." });
      return;
    }
    setActionBusy(true);
    setActionFeedback(null);
    try {
      await onUpdateSession(id, {
        problemText: editProblem.trim(),
        personalNote: editNote.trim(),
        status: editStatus,
      });
      setEditingSessionId(null);
      setActionFeedback({ type: "success", text: "ჩანაწერი წარმატებით განახლდა." });
    } catch (err) {
      setActionFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "განახლება ვერ მოხერხდა.",
      });
    } finally {
      setActionBusy(false);
    }
  };

  const startEditMaterial = (mat: TeacherMaterialRecord) => {
    setEditingMaterialId(mat.id);
    setEditMatTitle(mat.worksheetTitle);
    setEditMatNotes(mat.notes || "");
    setActionFeedback(null);
  };

  const saveEditMaterial = async (id: string) => {
    if (actionBusy || !editMatTitle.trim()) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      await onUpdateMaterial(id, {
        worksheetTitle: editMatTitle.trim(),
        notes: editMatNotes.trim(),
      });
      setEditingMaterialId(null);
      setActionFeedback({ type: "success", text: "მასწავლებლის მასალა განახლდა." });
    } catch (err) {
      setActionFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "მასალის განახლება ვერ მოხერხდა.",
      });
    } finally {
      setActionBusy(false);
    }
  };

  const handleDelete = async (
    collectionName: "sessions" | "quizResults" | "teacherMaterials",
    id: string
  ) => {
    if (actionBusy) return;
    setActionBusy(true);
    setActionFeedback(null);
    try {
      await onDeleteRecord(collectionName, id);
      setActionFeedback({ type: "success", text: "ჩანაწერი წაიშალა." });
    } catch (err) {
      setActionFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "წაშლა ვერ მოხერხდა.",
      });
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Data Error Banner */}
      {dataError && (
        <div className="animate-nabiji-shake bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-red-800 dark:text-red-200">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{dataError}</span>
          </div>
          {onRetryLoad && (
            <button
              type="button"
              onClick={() => void onRetryLoad()}
              className="nabiji-press px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 cursor-pointer"
            >
              თავიდან ცდა
            </button>
          )}
        </div>
      )}

      {/* CRUD Feedback Banner */}
      {actionFeedback && (
        <div
          className={`animate-nabiji-pop rounded-xl px-4 py-3 text-xs font-medium flex items-center justify-between gap-3 border ${
            actionFeedback.type === "success"
              ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200"
              : "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200"
          }`}
        >
          <span>{actionFeedback.text}</span>
          <button
            type="button"
            aria-label="დახურვა"
            onClick={() => setActionFeedback(null)}
            className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Rank & Motivation Card */}
      <div className="animate-nabiji-pop nabiji-card-hover bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-center gap-4">
          <NabijiMascot mood={totalPoints >= 100 ? "celebrating" : "cheering"} size="md" />
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-100">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{profile?.displayName || "მოსწავლე"} · მიმდინარე წოდება</span>
            </div>
            <h2 className="text-lg font-bold">{rankInfo.title}</h2>
            <p className="text-xs text-blue-100">
              {rankInfo.nextAt
                ? `შემდეგ დონემდე დარჩა ${rankInfo.nextAt - totalPoints} ქულა`
                : "უმაღლესი სასწავლო დონე მიღწეულია!"}
            </p>
          </div>
        </div>
        <div className="sm:w-56 space-y-1.5">
          <div className="flex justify-between text-xs font-medium text-blue-100 tabular-nums">
            <span>{totalPoints} ქულა</span>
            <span>{rankInfo.nextAt ? `${rankInfo.nextAt} ქულა` : "MAX"}</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-300 transition-all duration-700 ease-out"
              style={{ width: `${Math.max(8, rankPct)}%` }}
            />
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="nabiji-card-hover bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-5 space-y-1">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">დაგროვილი ქულა</div>
          <div className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {totalPoints}
          </div>
        </div>
        <div className="nabiji-card-hover bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-5 space-y-1">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">ამოხსნილი ამოცანა</div>
          <div className="text-xl sm:text-2xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {solvedCount} / {sessions.length}
          </div>
        </div>
        <div className="nabiji-card-hover bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-5 space-y-1">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">გავლილი ქვიზი</div>
          <div className="text-xl sm:text-2xl font-semibold text-blue-700 dark:text-blue-400 tabular-nums">
            {quizResults.length}
          </div>
        </div>
        <div className="nabiji-card-hover bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 sm:p-5 space-y-1">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">შენახული მასალა</div>
          <div className="text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {teacherMaterials.length}
          </div>
        </div>
      </div>

      {/* Visual Subject Breakdown */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            აქტივობა საგნების მიხედვით
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {subjectStats.map((st) => {
            const pct = Math.round((st.total / maxSubjectTotal) * 100);
            return (
              <div
                key={st.id}
                className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{st.label}</span>
                  <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                    {st.total} აქტივობა
                  </span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full transition-all duration-700 ease-out"
                    style={{ width: `${st.total === 0 ? 4 : pct}%` }}
                  />
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  ამოცანა: {st.sessCount} · ქვიზი: {st.quizCount}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Saved Tutoring Sessions — Full CRUD */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
              ამოცანების ისტორია და შენიშვნები
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
              ({filteredSessions.length})
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateForm((s) => !s)}
            className="nabiji-press w-full sm:w-auto min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
          >
            {showCreateForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showCreateForm ? "დახურვა" : "ახალი ჩანაწერის დამატება"}
          </button>
        </div>

        {/* Create Session Form */}
        {showCreateForm && (
          <form
            onSubmit={handleCreateSubmit}
            className="animate-nabiji-pop bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
          >
            <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              ახალი სასწავლო ჩანაწერის შექმნა
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value as SubjectId)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-100"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.shortLabel}
                  </option>
                ))}
              </select>
              <select
                value={newGrade}
                onChange={(e) => setNewGrade(e.target.value as GradeId)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-100"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    მე-{g} კლასი
                  </option>
                ))}
              </select>
              <select
                value={newStatus}
                onChange={(e) =>
                  setNewStatus(e.target.value === "solved" ? "solved" : "in_progress")
                }
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-slate-100"
              >
                <option value="in_progress">მიმდინარე</option>
                <option value="solved">ამოხსნილია</option>
              </select>
            </div>
            <input
              type="text"
              value={newProblem}
              onChange={(e) => setNewProblem(e.target.value)}
              placeholder="ჩაწერე ამოცანა ან საკითხი..."
              className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-base sm:text-sm text-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={newNote}
              onChange={(e) => setNewNote(e.target.value)}
              placeholder="პირადი შენიშვნა / დასამახსოვრებელი წესი (არასავალდებულო)..."
              className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-base sm:text-xs text-slate-900 dark:text-slate-100"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={actionBusy}
                className="nabiji-press w-full sm:w-auto min-h-[42px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {actionBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                შენახვა
              </button>
            </div>
          </form>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0 sm:flex-wrap">
            <button
              type="button"
              onClick={() => setSubjectFilter("all")}
              className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                subjectFilter === "all"
                  ? "bg-slate-900 dark:bg-blue-600 text-white"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
              }`}
            >
              ყველა
            </button>
            {SUBJECTS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSubjectFilter(s.id)}
                className={`px-3.5 py-2 sm:py-1.5 min-h-[38px] sm:min-h-0 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  subjectFilter === s.id
                    ? "bg-slate-900 dark:bg-blue-600 text-white"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                }`}
              >
                {s.shortLabel}
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <Search className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ძიება ამოცანებში..."
              className="w-full min-h-[42px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-9 sm:pl-8 pr-3 py-2 sm:py-1.5 text-base sm:text-xs text-slate-900 dark:text-slate-100 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        {isLoadingData ? (
          <div className="py-8 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
            <span>იტვირთება შენი მონაცემები MongoDB-დან...</span>
          </div>
        ) : filteredSessions.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
            {sessions.length === 0
              ? "ჯერ არ გაქვს შენახული ამოცანა. გადადი „ასისტენტი“ გვერდზე ან დაამატე ჩანაწერი ზემოთ!"
              : "ფილტრის მიხედვით ჩანაწერები ვერ მოიძებნა."}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredSessions.map((sess) => {
              const subj = SUBJECTS.find((s) => s.id === sess.subject)?.shortLabel || sess.subject;
              const isEditing = editingSessionId === sess.id;

              if (isEditing) {
                return (
                  <div key={sess.id} className="py-4 space-y-2.5 animate-nabiji-pop">
                    <input
                      type="text"
                      value={editProblem}
                      onChange={(e) => setEditProblem(e.target.value)}
                      className="w-full rounded-lg border border-blue-400 dark:border-blue-600 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                      <input
                        type="text"
                        value={editNote}
                        onChange={(e) => setEditNote(e.target.value)}
                        placeholder="პირადი შენიშვნა..."
                        className="sm:col-span-8 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <select
                        value={editStatus}
                        onChange={(e) =>
                          setEditStatus(e.target.value === "solved" ? "solved" : "in_progress")
                        }
                        className="sm:col-span-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                      >
                        <option value="in_progress">მიმდინარე</option>
                        <option value="solved">ამოხსნილია</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingSessionId(null)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg cursor-pointer"
                      >
                        გაუქმება
                      </button>
                      <button
                        type="button"
                        disabled={actionBusy}
                        onClick={() => void saveEditSession(sess.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        შენახვა
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={sess.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {subj} · მე-{sess.grade} კლასი · მინიშნება {sess.hintLevel}/3 · მცდელობა{" "}
                      {sess.attemptsCount} ·{" "}
                      <span
                        className={
                          sess.status === "solved"
                            ? "text-emerald-700 dark:text-emerald-400 font-medium"
                            : "text-amber-700 dark:text-amber-400"
                        }
                      >
                        {sess.status === "solved" ? "ამოხსნილია" : "მიმდინარე"}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-slate-900 dark:text-slate-100 line-clamp-2 sm:truncate">
                      {sess.problemText}
                    </div>
                    {sess.personalNote && (
                      <div className="text-xs text-blue-700 dark:text-blue-300 line-clamp-2 sm:truncate">
                        შენიშვნა: {sess.personalNote}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 sm:gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void onResumeSession(sess)}
                      className="nabiji-press flex-1 sm:flex-none min-h-[40px] sm:min-h-0 inline-flex items-center justify-center gap-1.5 px-3.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 rounded-lg cursor-pointer"
                    >
                      გახსნა
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="რედაქტირება"
                      title="რედაქტირება"
                      onClick={() => startEditSession(sess)}
                      className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 text-slate-400 hover:text-blue-600 bg-slate-50 sm:bg-transparent dark:bg-slate-800/60 sm:dark:bg-transparent rounded-lg transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="წაშლა"
                      title="წაშლა"
                      onClick={() => void handleDelete("sessions", sess.id)}
                      className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-2 text-slate-400 hover:text-red-600 bg-slate-50 sm:bg-transparent dark:bg-slate-800/60 sm:dark:bg-transparent rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Quiz Results & Teacher Materials */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              ქვიზების შედეგები
            </h3>
          </div>
          {quizResults.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">ჯერ არ გაგივლია სწრაფი ქვიზი.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {quizResults.map((q) => {
                const subj = SUBJECTS.find((s) => s.id === q.subject)?.shortLabel || q.subject;
                return (
                  <div key={q.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {subj} · მე-{q.grade} კლასი
                      </div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {q.quizTitle}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        <CheckCircle2 className="w-4 h-4" />
                        {q.score}/{q.totalQuestions}
                      </span>
                      <button
                        type="button"
                        aria-label="წაშლა"
                        onClick={() => void handleDelete("quizResults", q.id)}
                        className="min-h-[38px] min-w-[38px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-slate-700 dark:text-slate-300" />
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              მასწავლებლის ბიბლიოთეკა
            </h3>
          </div>
          {teacherMaterials.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              მასწავლებლის სტუდიაში შენახული კონსპექტები და სავარჯიშოები აქ გამოჩნდება.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {teacherMaterials.map((mat) => {
                const subj = SUBJECTS.find((s) => s.id === mat.subject)?.shortLabel || mat.subject;
                const isEditingMat = editingMaterialId === mat.id;

                if (isEditingMat) {
                  return (
                    <div key={mat.id} className="py-3 space-y-2 animate-nabiji-pop">
                      <input
                        type="text"
                        value={editMatTitle}
                        onChange={(e) => setEditMatTitle(e.target.value)}
                        className="w-full rounded-lg border border-blue-400 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <input
                        type="text"
                        value={editMatNotes}
                        onChange={(e) => setEditMatNotes(e.target.value)}
                        placeholder="მასწავლებლის შენიშვნა..."
                        className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingMaterialId(null)}
                          className="px-2.5 py-1 text-xs bg-slate-100 dark:bg-slate-800 rounded-md cursor-pointer"
                        >
                          გაუქმება
                        </button>
                        <button
                          type="button"
                          disabled={actionBusy}
                          onClick={() => void saveEditMaterial(mat.id)}
                          className="px-2.5 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-md cursor-pointer"
                        >
                          შენახვა
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={mat.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {subj} · მე-{mat.grade} კლასი · {mat.exercisesCount} სავარჯიშო
                      </div>
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {mat.worksheetTitle}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                        {mat.notes ? `შენიშვნა: ${mat.notes}` : mat.coreIdea}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label="რედაქტირება"
                        onClick={() => startEditMaterial(mat)}
                        className="min-h-[38px] min-w-[38px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-blue-600 rounded-lg transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="წაშლა"
                        onClick={() => void handleDelete("teacherMaterials", mat.id)}
                        className="min-h-[38px] min-w-[38px] sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center p-1.5 text-slate-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
