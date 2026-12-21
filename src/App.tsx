import { useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Award, Moon, Sparkles, Sun } from "lucide-react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { apiDelete, apiGet, apiPatch, apiPost, postJson } from "./lib/api";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { StudentTutorWorkspace, type TutorApiResponse } from "./components/StudentTutorWorkspace";
import { QuickQuizWorkspace } from "./components/QuickQuizWorkspace";
import { TeacherStudioWorkspace } from "./components/TeacherStudioWorkspace";
import { ProgressDashboard } from "./components/ProgressDashboard";
import { CheerPopup } from "./components/CheerPopup";
import { NabijiMascot } from "./components/NabijiMascot";
import { AuthPage } from "./pages/AuthPage";
import {
  HERO_COVER_IMAGE,
  type CheerState,
  type ConversationTurn,
  type GradeId,
  type LearningSessionRecord,
  type QuizResultRecord,
  type SubjectId,
  type TeacherMaterialRecord,
  type TeacherPackage,
  type TutorLoadingAction,
} from "./types";

const LOCAL_SESSIONS_KEY = "nabiji_local_sessions_v1";
const LOCAL_QUIZZES_KEY = "nabiji_local_quizzes_v1";
const THEME_KEY = "nabiji_theme_v1";

const ENCOURAGING_HINTS = [
  "პირველი ნაბიჯი გადადგმულია — ეს უკვე საქმის ნახევარია!",
  "მთავარია დაწყება! არქიმედესაც აბაზანაში გაუჩნდა იდეა.",
  "კარგი დასაწყისია! წაიკითხე მინიშნება და სცადე შენი ვერსია.",
];

const ATTEMPT_CHEERS = [
  "მცდელობა დაფასებულია! ტვინი სწორედ შეცდომებზე ძლიერდება.",
  "ძალიან ახლოს ხარ! შეხედე მინიშნებას და სცადე კიდევ ერთხელ.",
  "ყოჩაღ, რომ არ დანებდი — ნაბიჯ-ნაბიჯ აუცილებლად გამოვა!",
];

const HERO_MASCOT_QUOTES = [
  "ყოველი დიდი აღმოჩენა ერთი გააზრებული კითხვით იწყება!",
  "მინიშნება გეხმარება ფიქრში — მთავარ გმირად კი მაინც შენ რჩები!",
  "თუ ამოცანა რთულია, დაშალე პატარა ნაბიჯებად — ერთად ვიზამთ!",
  "იცი? შეცდომა ტვინში ახალ ნეირონულ ბილიკებს აშენებს!",
];

function AppShell() {
  const { user, authReady, logout, patchLocalStats } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [subject, setSubject] = useState<SubjectId>("math");
  const [grade, setGrade] = useState<GradeId>("9");
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === "dark";
    } catch {
      return false;
    }
  });

  // Cloud / Local Data State
  const [sessions, setSessions] = useState<LearningSessionRecord[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_SESSIONS_KEY);
      return raw ? (JSON.parse(raw) as LearningSessionRecord[]) : [];
    } catch {
      return [];
    }
  });
  const [quizResults, setQuizResults] = useState<QuizResultRecord[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_QUIZZES_KEY);
      return raw ? (JSON.parse(raw) as QuizResultRecord[]) : [];
    } catch {
      return [];
    }
  });
  const [teacherMaterials, setTeacherMaterials] = useState<TeacherMaterialRecord[]>([]);
  const [isDashboardLoading, setIsDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);

  // Active Tutor Session State
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [problemText, setProblemText] = useState("");
  const [activeImage, setActiveImage] = useState<{ base64: string; mimeType: string } | null>(null);
  const [turns, setTurns] = useState<ConversationTurn[]>([]);
  const [hintLevel, setHintLevel] = useState(1);
  const [attemptsCount, setAttemptsCount] = useState(0);
  const [sessionStatus, setSessionStatus] = useState<"idle" | "in_progress" | "solved">("idle");
  const [loadingAction, setLoadingAction] = useState<TutorLoadingAction>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Quiz prefill, cheerful popup & mascot state
  const [quizPrefillTopic, setQuizPrefillTopic] = useState("");
  const [cheer, setCheer] = useState<CheerState | null>(null);
  const [mascotQuoteIdx, setMascotQuoteIdx] = useState<number | null>(null);
  const [mascotJumpKey, setMascotJumpKey] = useState(0);

  const solvedCount = sessions.filter((s) => s.status === "solved").length;
  const totalPoints =
    user?.totalPoints ?? solvedCount * 20 + quizResults.reduce((a, b) => a + b.score * 10, 0);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    try {
      localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
    } catch {
      // ignore
    }
  }, [isDark]);

  useEffect(() => {
    if (!cheer || cheer.variant !== "toast") return;
    const t = setTimeout(() => setCheer(null), 5500);
    return () => clearTimeout(t);
  }, [cheer]);

  const showToast = (title: string, message: string) => {
    setCheer({
      id: `toast_${Date.now()}`,
      variant: "toast",
      title,
      message,
    });
  };

  const showCelebration = (title: string, message: string, badgeText: string, points: number) => {
    setCheer({
      id: `cel_${Date.now()}`,
      variant: "celebration",
      title,
      message,
      badgeText,
      points,
    });
  };

  const loadCloudData = useCallback(async () => {
    if (!user) return;
    setIsDashboardLoading(true);
    setDashboardError(null);
    try {
      const [sessRes, quizRes, matRes] = await Promise.all([
        apiGet<{ sessions: LearningSessionRecord[] }>("/api/sessions", "სესიების ჩატვირთვა ვერ მოხერხდა."),
        apiGet<{ quizResults: QuizResultRecord[] }>("/api/quizzes", "ქვიზების ჩატვირთვა ვერ მოხერხდა."),
        apiGet<{ teacherMaterials: TeacherMaterialRecord[] }>(
          "/api/materials",
          "მასალების ჩატვირთვა ვერ მოხერხდა."
        ),
      ]);
      setSessions(sessRes.sessions);
      setQuizResults(quizRes.quizResults);
      setTeacherMaterials(matRes.teacherMaterials);
    } catch (err) {
      setDashboardError(err instanceof Error ? err.message : "მონაცემების ჩატვირთვა ვერ მოხერხდა.");
    } finally {
      setIsDashboardLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void loadCloudData();
    } else if (authReady) {
      setTeacherMaterials([]);
      try {
        const rawS = localStorage.getItem(LOCAL_SESSIONS_KEY);
        const rawQ = localStorage.getItem(LOCAL_QUIZZES_KEY);
        setSessions(rawS ? (JSON.parse(rawS) as LearningSessionRecord[]) : []);
        setQuizResults(rawQ ? (JSON.parse(rawQ) as QuizResultRecord[]) : []);
      } catch {
        setSessions([]);
        setQuizResults([]);
      }
    }
  }, [user, authReady, loadCloudData]);

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(sessions.slice(0, 15)));
      } catch {
        // ignore
      }
    }
  }, [sessions, user]);

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(LOCAL_QUIZZES_KEY, JSON.stringify(quizResults.slice(0, 15)));
      } catch {
        // ignore
      }
    }
  }, [quizResults, user]);

  const handleLogout = () => {
    logout();
    setActiveSessionId(null);
    setTeacherMaterials([]);
    navigate("/");
    showToast("გამოსვლა", "თქვენ წარმატებით გამოხვედით ანგარიშიდან.");
  };

  const handleMascotTap = () => {
    setMascotJumpKey((k) => k + 1);
    setMascotQuoteIdx((prev) =>
      prev === null ? 0 : (prev + 1) % HERO_MASCOT_QUOTES.length
    );
  };

  const callTutorApi = async (payload: {
    mode: "hint" | "next_hint" | "check_attempt" | "full_explanation";
    problem: string;
    imageBase64?: string;
    imageMimeType?: string;
    attemptText?: string;
    hintLvl: number;
    previousGuidance: string[];
  }): Promise<TutorApiResponse> => {
    return postJson<TutorApiResponse>(
      "/api/tutor/step",
      {
        subject,
        grade,
        problem: payload.problem,
        imageBase64: payload.imageBase64 || "",
        imageMimeType: payload.imageMimeType || "",
        mode: payload.mode,
        attemptText: payload.attemptText || "",
        hintLevel: payload.hintLvl,
        previousGuidance: payload.previousGuidance,
      },
      "AI სერვერთან დაკავშირება ვერ მოხერხდა."
    );
  };

  const handleStartProblem = async (
    problem: string,
    imagePayload?: { base64: string; mimeType: string; previewUrl: string }
  ) => {
    setLoadingAction("start");
    setErrorMessage(null);
    setProblemText(problem);
    setActiveImage(
      imagePayload ? { base64: imagePayload.base64, mimeType: imagePayload.mimeType } : null
    );
    setHintLevel(1);
    setAttemptsCount(0);
    setSessionStatus("in_progress");

    const studentTurn: ConversationTurn = {
      id: `local_${Date.now()}_q`,
      sender: "student",
      kind: "problem",
      text: problem,
      imagePreview: imagePayload?.previewUrl,
      createdAtMs: Date.now(),
    };
    setTurns([studentTurn]);

    try {
      const aiRes = await callTutorApi({
        mode: "hint",
        problem,
        imageBase64: imagePayload?.base64,
        imageMimeType: imagePayload?.mimeType,
        hintLvl: 1,
        previousGuidance: [],
      });

      const aiTurn: ConversationTurn = {
        id: `local_${Date.now()}_h1`,
        sender: "ai",
        kind: "hint",
        headline: aiRes.headline || "პირველი ნაბიჯი",
        text: aiRes.guidance,
        guidingQuestion: aiRes.guidingQuestion,
        keyTakeaway: aiRes.keyTakeaway,
        visualGraph: aiRes.visualGraph,
        createdAtMs: Date.now(),
      };
      setTurns([studentTurn, aiTurn]);

      showToast(
        "გააზრებული სტარტი",
        ENCOURAGING_HINTS[Math.floor(Math.random() * ENCOURAGING_HINTS.length)]
      );

      if (user) {
        try {
          const created = await apiPost<{ session: LearningSessionRecord }>(
            "/api/sessions",
            {
              subject,
              grade,
              problemText: problem,
              hintLevel: 1,
              attemptsCount: 0,
              status: "in_progress",
              lastHeadline: aiTurn.headline || "პირველი ნაბიჯი",
              lastGuidance: aiRes.guidance,
              turns: [
                { ...studentTurn, imagePreview: undefined },
                aiTurn,
              ],
            },
            "სესიის შენახვა ვერ მოხერხდა."
          );
          setActiveSessionId(created.session.id);
          setSessions((prev) => [created.session, ...prev]);
          return;
        } catch (persistErr) {
          console.error("Failed persisting new session:", persistErr);
        }
      }

      const guestId = `guest_${Date.now()}`;
      setActiveSessionId(guestId);
      setSessions((prev) => [
        {
          id: guestId,
          ownerId: "guest",
          subject,
          grade,
          problemText: problem,
          hintLevel: 1,
          attemptsCount: 0,
          status: "in_progress",
          lastHeadline: aiTurn.headline || "პირველი ნაბიჯი",
          lastGuidance: aiRes.guidance,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        },
        ...prev,
      ]);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "შეცდომა მინიშნების მიღებისას.");
      setTurns([]);
      setActiveImage(null);
      setSessionStatus("idle");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleRequestNextHint = async () => {
    if (!problemText || hintLevel >= 3 || loadingAction !== null) return;
    const nextLvl = Math.min(3, hintLevel + 1);
    setLoadingAction("next_hint");
    setErrorMessage(null);

    try {
      const prevTexts = turns.filter((t) => t.sender === "ai").map((t) => t.text);
      const aiRes = await callTutorApi({
        mode: "next_hint",
        problem: problemText,
        imageBase64: activeImage?.base64,
        imageMimeType: activeImage?.mimeType,
        hintLvl: nextLvl,
        previousGuidance: prevTexts,
      });

      const aiTurn: ConversationTurn = {
        id: `local_${Date.now()}_h${nextLvl}`,
        sender: "ai",
        kind: "hint",
        headline: aiRes.headline || `მე-${nextLvl} მინიშნება`,
        text: aiRes.guidance,
        guidingQuestion: aiRes.guidingQuestion,
        keyTakeaway: aiRes.keyTakeaway,
        visualGraph: aiRes.visualGraph,
        createdAtMs: Date.now(),
      };

      setHintLevel(nextLvl);
      setTurns((prev) => [...prev, aiTurn]);

      if (user && activeSessionId && !activeSessionId.startsWith("guest_")) {
        try {
          const res = await apiPatch<{ session: LearningSessionRecord }>(
            `/api/sessions/${activeSessionId}`,
            {
              hintLevel: nextLvl,
              attemptsCount,
              lastHeadline: aiTurn.headline || `მე-${nextLvl} მინიშნება`,
              lastGuidance: aiRes.guidance,
              appendTurns: [aiTurn],
            }
          );
          setSessions((prev) =>
            prev.map((s) => (s.id === activeSessionId ? res.session : s))
          );
          return;
        } catch (persistErr) {
          console.error("Failed persisting next hint:", persistErr);
        }
      }

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? {
                ...s,
                hintLevel: nextLvl,
                lastHeadline: aiTurn.headline || s.lastHeadline,
                lastGuidance: aiRes.guidance,
                updatedAtMs: Date.now(),
              }
            : s
        )
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "შეცდომა მინიშნების მიღებისას.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCheckAttempt = async (attempt: string): Promise<boolean> => {
    if (!problemText || loadingAction !== null) return false;
    setLoadingAction("check_attempt");
    setErrorMessage(null);
    const nextAttempts = attemptsCount + 1;

    const studentTurn: ConversationTurn = {
      id: `local_${Date.now()}_att`,
      sender: "student",
      kind: "attempt",
      text: attempt,
      createdAtMs: Date.now(),
    };
    setTurns((prev) => [...prev, studentTurn]);

    try {
      const prevTexts = turns.filter((t) => t.sender === "ai").map((t) => t.text);
      const aiRes = await callTutorApi({
        mode: "check_attempt",
        problem: problemText,
        imageBase64: activeImage?.base64,
        imageMimeType: activeImage?.mimeType,
        attemptText: attempt,
        hintLvl: hintLevel,
        previousGuidance: prevTexts,
      });

      setAttemptsCount(nextAttempts);
      const solvedNow = Boolean(aiRes.isCorrect);
      const nextStatus = solvedNow ? "solved" : "in_progress";
      if (solvedNow) {
        setSessionStatus("solved");
        showCelebration(
          "ბრავო! სწორად ამოხსენი!",
          "შენ თავად მიხვედი სწორ პასუხამდე მინიშნებების დახმარებით. სწორედ ასე ყალიბდება ნამდვილი ცოდნა!",
          "დამოუკიდებელი აზროვნება",
          25
        );
      } else {
        showToast(
          "შეცდომაც წინსვლაა!",
          ATTEMPT_CHEERS[Math.floor(Math.random() * ATTEMPT_CHEERS.length)]
        );
      }

      const aiTurn: ConversationTurn = {
        id: `local_${Date.now()}_fb`,
        sender: "ai",
        kind: "feedback",
        headline: aiRes.headline || (solvedNow ? "სწორია!" : "მცდელობის ანალიზი"),
        text: aiRes.guidance,
        guidingQuestion: aiRes.guidingQuestion,
        strengths: aiRes.strengths,
        specificError: aiRes.specificError,
        isCorrect: solvedNow,
        keyTakeaway: aiRes.keyTakeaway,
        visualGraph: aiRes.visualGraph,
        createdAtMs: Date.now(),
      };
      setTurns((prev) => [...prev, aiTurn]);

      if (user && activeSessionId && !activeSessionId.startsWith("guest_")) {
        try {
          const res = await apiPatch<{
            session: LearningSessionRecord;
            stats?: { totalPoints: number; completedSessions: number };
          }>(`/api/sessions/${activeSessionId}`, {
            hintLevel,
            attemptsCount: nextAttempts,
            status: nextStatus,
            lastHeadline: aiTurn.headline || "მცდელობის ანალიზი",
            lastGuidance: aiRes.guidance,
            appendTurns: [studentTurn, aiTurn],
            awardPoints: 25,
          });
          if (res.stats) {
            patchLocalStats(res.stats);
          }
          setSessions((prev) =>
            prev.map((s) => (s.id === activeSessionId ? res.session : s))
          );
          return true;
        } catch (persistErr) {
          console.error("Failed persisting attempt:", persistErr);
        }
      }

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? {
                ...s,
                attemptsCount: nextAttempts,
                status: nextStatus,
                lastHeadline: aiTurn.headline || s.lastHeadline,
                lastGuidance: aiRes.guidance,
                updatedAtMs: Date.now(),
              }
            : s
        )
      );
      return true;
    } catch (err) {
      setTurns((prev) => prev.filter((t) => t.id !== studentTurn.id));
      setErrorMessage(err instanceof Error ? err.message : "შეცდომა მცდელობის შემოწმებისას.");
      return false;
    } finally {
      setLoadingAction(null);
    }
  };

  const handleRequestFullExplanation = async () => {
    if (!problemText || loadingAction !== null) return;
    setLoadingAction("full_explanation");
    setErrorMessage(null);

    try {
      const prevTexts = turns.filter((t) => t.sender === "ai").map((t) => t.text);
      const aiRes = await callTutorApi({
        mode: "full_explanation",
        problem: problemText,
        imageBase64: activeImage?.base64,
        imageMimeType: activeImage?.mimeType,
        hintLvl: hintLevel,
        previousGuidance: prevTexts,
      });

      setSessionStatus("solved");

      const aiTurn: ConversationTurn = {
        id: `local_${Date.now()}_exp`,
        sender: "ai",
        kind: "explanation",
        headline: aiRes.headline || "სრული ნაბიჯ-ნაბიჯ ახსნა",
        text: aiRes.guidance,
        steps: aiRes.steps,
        finalAnswer: aiRes.finalAnswer,
        keyTakeaway: aiRes.keyTakeaway,
        visualGraph: aiRes.visualGraph,
        createdAtMs: Date.now(),
      };
      setTurns((prev) => [...prev, aiTurn]);

      if (user && activeSessionId && !activeSessionId.startsWith("guest_")) {
        try {
          const res = await apiPatch<{
            session: LearningSessionRecord;
            stats?: { totalPoints: number; completedSessions: number };
          }>(`/api/sessions/${activeSessionId}`, {
            hintLevel,
            attemptsCount,
            status: "solved",
            lastHeadline: aiTurn.headline || "სრული ახსნა",
            lastGuidance: aiRes.guidance,
            appendTurns: [aiTurn],
            awardPoints: 15,
          });
          if (res.stats) {
            patchLocalStats(res.stats);
          }
          setSessions((prev) =>
            prev.map((s) => (s.id === activeSessionId ? res.session : s))
          );
          return;
        } catch (persistErr) {
          console.error("Failed persisting explanation:", persistErr);
        }
      }

      setSessions((prev) =>
        prev.map((s) =>
          s.id === activeSessionId
            ? {
                ...s,
                status: "solved",
                lastHeadline: aiTurn.headline || s.lastHeadline,
                lastGuidance: aiRes.guidance,
                updatedAtMs: Date.now(),
              }
            : s
        )
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "სრული ახსნის მიღება ვერ მოხერხდა.");
    } finally {
      setLoadingAction(null);
    }
  };

  const handleResetSession = () => {
    setActiveSessionId(null);
    setProblemText("");
    setActiveImage(null);
    setTurns([]);
    setHintLevel(1);
    setAttemptsCount(0);
    setSessionStatus("idle");
    setLoadingAction(null);
    setErrorMessage(null);
  };

  const handleResumeSession = async (sess: LearningSessionRecord) => {
    setSubject(sess.subject);
    setGrade(sess.grade);
    setActiveSessionId(sess.id);
    setProblemText(sess.problemText);
    setActiveImage(null);
    setHintLevel(sess.hintLevel);
    setAttemptsCount(sess.attemptsCount);
    setSessionStatus(sess.status);
    setLoadingAction(null);
    setErrorMessage(null);
    navigate("/");

    if (user && !sess.id.startsWith("guest_")) {
      try {
        const res = await apiGet<{ session: LearningSessionRecord }>(`/api/sessions/${sess.id}`);
        if (res.session.turns && res.session.turns.length > 0) {
          setTurns(res.session.turns);
          return;
        }
      } catch (err) {
        console.error("Could not load session turns:", err);
      }
    }

    setTurns([
      {
        id: `${sess.id}_q`,
        sender: "student",
        kind: "problem",
        text: sess.problemText,
        createdAtMs: sess.createdAtMs,
      },
      {
        id: `${sess.id}_last`,
        sender: "ai",
        kind: "hint",
        headline: sess.lastHeadline || "ბოლო მინიშნება",
        text: sess.lastGuidance || sess.personalNote || "გააგრძელე ამოცანაზე მუშაობა!",
        createdAtMs: sess.updatedAtMs,
      },
    ]);
  };

  const handleQuizCompleted = async (payload: {
    subject: SubjectId;
    grade: GradeId;
    quizTitle: string;
    score: number;
    totalQuestions: number;
  }) => {
    const earned = payload.score * 10;
    if (payload.score === payload.totalQuestions) {
      showCelebration(
        "იდეალური შედეგი ქვიზში!",
        `ყველა კითხვას უპასუხე შეცდომის გარეშე (${payload.score}/${payload.totalQuestions}). თემა ბოლომდე გააზრებულია!`,
        "უმაღლესი შედეგი",
        earned
      );
    } else if (payload.score >= 2) {
      showCelebration(
        "ძალიან კარგი შედეგია!",
        `დააგროვე ${payload.score}/${payload.totalQuestions}. გადაავლე თვალი განმარტებებს და სრულყოფილებამდე ერთი ნაბიჯია.`,
        "წარმატებული თვითშემოწმება",
        earned
      );
    } else {
      showToast(
        "კარგი ვარჯიშია!",
        "ქვიზის განმარტებები დაგეხმარება რთული დეტალების დაჭერაში — სცადე კიდევ ერთი!"
      );
    }

    if (user) {
      try {
        const res = await apiPost<{
          quizResult: QuizResultRecord;
          stats?: { totalPoints: number; quizzesPassed: number };
        }>("/api/quizzes", payload, "ქვიზის შედეგის შენახვა ვერ მოხერხდა.");
        setQuizResults((prev) => [res.quizResult, ...prev]);
        if (res.stats) {
          patchLocalStats(res.stats);
        }
        return;
      } catch (persistErr) {
        console.error("Failed persisting quiz result:", persistErr);
      }
    }

    setQuizResults((prev) => [
      {
        id: `local_quiz_${Date.now()}`,
        ownerId: user?.uid || "guest",
        ...payload,
        createdAtMs: Date.now(),
      },
      ...prev,
    ]);
  };

  const handleSaveTeacherMaterial = async (pkg: TeacherPackage, topic: string) => {
    if (!user) return;
    const res = await apiPost<{ teacherMaterial: TeacherMaterialRecord }>(
      "/api/materials",
      {
        subject,
        grade,
        topic,
        worksheetTitle: pkg.worksheetTitle,
        coreIdea: pkg.conspectus.coreIdea,
        exercisesCount: pkg.exercises.length,
      },
      "მასწავლებლის მასალის შენახვა ვერ მოხერხდა."
    );
    setTeacherMaterials((prev) => [res.teacherMaterial, ...prev]);
    showToast("შენახულია", "სასწავლო მასალა დაემატა მასწავლებლის ბიბლიოთეკას.");
  };

  const handleCreateSession = async (payload: {
    subject: SubjectId;
    grade: GradeId;
    problemText: string;
    personalNote?: string;
    status?: "in_progress" | "solved";
  }) => {
    const res = await apiPost<{ session: LearningSessionRecord }>(
      "/api/sessions",
      payload,
      "სასწავლო ჩანაწერის შექმნა ვერ მოხერხდა."
    );
    setSessions((prev) => [res.session, ...prev]);
    if (payload.status === "solved") {
      await loadCloudData();
    }
  };

  const handleUpdateSession = async (
    id: string,
    updates: {
      problemText?: string;
      personalNote?: string;
      status?: "in_progress" | "solved";
    }
  ) => {
    const res = await apiPatch<{
      session: LearningSessionRecord;
      stats?: { totalPoints: number; completedSessions: number };
    }>(`/api/sessions/${id}`, updates, "ჩანაწერის განახლება ვერ მოხერხდა.");
    setSessions((prev) => prev.map((s) => (s.id === id ? res.session : s)));
    if (res.stats) {
      patchLocalStats(res.stats);
    }
  };

  const handleUpdateMaterial = async (
    id: string,
    updates: { worksheetTitle?: string; notes?: string }
  ) => {
    const res = await apiPatch<{ teacherMaterial: TeacherMaterialRecord }>(
      `/api/materials/${id}`,
      updates,
      "მასალის განახლება ვერ მოხერხდა."
    );
    setTeacherMaterials((prev) =>
      prev.map((m) => (m.id === id ? res.teacherMaterial : m))
    );
  };

  const handleDeleteRecord = async (
    collectionName: "sessions" | "quizResults" | "teacherMaterials",
    id: string
  ) => {
    const endpoint =
      collectionName === "sessions"
        ? `/api/sessions/${id}`
        : collectionName === "quizResults"
          ? `/api/quizzes/${id}`
          : `/api/materials/${id}`;

    await apiDelete(endpoint, "ჩანაწერის წაშლა ვერ მოხერხდა.");

    if (collectionName === "sessions") {
      setSessions((prev) => prev.filter((s) => s.id !== id));
      if (activeSessionId === id) handleResetSession();
    } else if (collectionName === "quizResults") {
      setQuizResults((prev) => prev.filter((q) => q.id !== id));
    } else {
      setTeacherMaterials((prev) => prev.filter((m) => m.id !== id));
    }
  };

  const isTutorHome = location.pathname === "/" && turns.length === 0;

  return (
    <div className="min-h-screen overflow-x-clip bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors">
      <Navbar user={user} authReady={authReady} onLogout={handleLogout} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-6 space-y-5 sm:space-y-6">
        {/* Workspace Utility Row */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2.5 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-medium">სასკოლო AI სივრცე · მე-{grade} კლასი</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate("/progress")}
              className="nabiji-press inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg border border-amber-200 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              title="ჩემი პროგრესის ნახვა"
            >
              <Award className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span className="tabular-nums">{totalPoints} ქულა</span>
            </button>
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="nabiji-press inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden min-[380px]:inline">დღის რეჟიმი</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-600" />
                  <span className="hidden min-[380px]:inline">ღამის რეჟიმი</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Visual Hero Banner on Tutor Start State */}
        {isTutorHome && (
          <section className="animate-nabiji-pop relative overflow-hidden rounded-2xl bg-slate-900 text-slate-50 border border-slate-800">
            <img
              src={HERO_COVER_IMAGE}
              alt="ნაბიჯი სასწავლო ბილიკი"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-900/85 to-slate-900/50" />

            <div aria-hidden="true" className="hidden sm:block pointer-events-none select-none">
              <span className="absolute top-4 right-1/3 text-lg font-mono text-blue-300/20 animate-nabiji-float-slow">
                ∑
              </span>
              <span className="absolute bottom-5 right-1/4 text-xl font-mono text-amber-300/20 animate-nabiji-float [animation-delay:600ms]">
                π
              </span>
              <span className="absolute top-8 right-12 text-base font-mono text-emerald-300/20 animate-nabiji-float-slow [animation-delay:1200ms]">
                Δ
              </span>
              <span className="absolute bottom-4 left-1/2 text-sm text-cyan-300/20 animate-nabiji-float [animation-delay:900ms]">
                ✦
              </span>
            </div>

            <div className="relative z-10 p-4 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
              <div className="space-y-2.5 sm:space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-amber-400">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse shrink-0" />
                  <span>ჭკვიანი სასკოლო AI ასისტენტი · 7–12 კლასი</span>
                </div>
                <h1 className="text-xl sm:text-3xl font-bold tracking-tight leading-snug text-balance">
                  არა მზა პასუხი — გააზრებული პირველი ნაბიჯი ყოველ გაკვეთილზე
                </h1>
                <p className="text-xs sm:text-base text-slate-200 leading-relaxed">
                  „ნაბიჯი“ არ გიწერს მზა დავალებას გადასაწერად. ის გაძლევს ზუსტ საწყის ბიძგს, ამოწმებს შენს მცდელობას და გეხმარება ამოცანის დამოუკიდებლად ამოხსნაში.
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleMascotTap}
                    className="nabiji-press group w-full sm:w-auto inline-flex items-center gap-3 bg-slate-950/75 hover:bg-slate-950/95 border border-slate-700/90 hover:border-blue-400/70 rounded-2xl px-3.5 py-2.5 text-left cursor-pointer"
                  >
                    <div key={mascotJumpKey} className={`shrink-0 ${mascotJumpKey > 0 ? "animate-nabiji-wiggle" : ""}`}>
                      <NabijiMascot mood={mascotQuoteIdx !== null ? "cheering" : "idle"} size="sm" />
                    </div>
                    <div className="text-xs min-w-0">
                      <div className="font-semibold text-blue-300 group-hover:text-blue-200">
                        {mascotQuoteIdx !== null ? "ნაბიჯი-ბოტი ამბობს:" : "დამიწკაპე გამხნევებისთვის!"}
                      </div>
                      <div className="text-slate-200 sm:max-w-sm leading-snug">
                        {mascotQuoteIdx !== null
                          ? HERO_MASCOT_QUOTES[mascotQuoteIdx]
                          : "გამარჯობა! მზად ვარ ერთად ამოვხსნათ დღევანდელი ამოცანები."}
                      </div>
                    </div>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 sm:grid sm:grid-cols-3 sm:gap-3 shrink-0 text-left">
                <div className="nabiji-card-hover bg-slate-950/75 backdrop-blur-xs border border-slate-700/80 rounded-xl px-3 py-2.5 sm:p-3.5">
                  <div className="text-[11px] sm:text-xs text-slate-400">მეთოდი</div>
                  <div className="text-xs sm:text-sm font-semibold text-white mt-0.5 sm:mt-1">სოკრატული</div>
                </div>
                <div className="nabiji-card-hover bg-slate-950/75 backdrop-blur-xs border border-slate-700/80 rounded-xl px-3 py-2.5 sm:p-3.5">
                  <div className="text-[11px] sm:text-xs text-slate-400">ფოტო-ამოცნობა</div>
                  <div className="text-xs sm:text-sm font-semibold text-white mt-0.5 sm:mt-1">მხარდაჭერილი</div>
                </div>
                <div className="nabiji-card-hover bg-slate-950/75 backdrop-blur-xs border border-slate-700/80 rounded-xl px-3 py-2.5 sm:p-3.5">
                  <div className="text-[11px] sm:text-xs text-slate-400">მხარდაჭერა</div>
                  <div className="text-xs sm:text-sm font-semibold text-white mt-0.5 sm:mt-1 tabular-nums">24/7 ღია</div>
                </div>
              </div>
            </div>
          </section>
        )}

        <div key={location.pathname} className="animate-nabiji-tab">
          <Routes>
            <Route
              path="/"
              element={
                <StudentTutorWorkspace
                  subject={subject}
                  grade={grade}
                  onSubjectChange={setSubject}
                  onGradeChange={setGrade}
                  activeSessionId={activeSessionId}
                  problemText={problemText}
                  turns={turns}
                  hintLevel={hintLevel}
                  attemptsCount={attemptsCount}
                  status={sessionStatus}
                  recentSessions={sessions}
                  onStartProblem={handleStartProblem}
                  onRequestNextHint={handleRequestNextHint}
                  onCheckAttempt={handleCheckAttempt}
                  onRequestFullExplanation={handleRequestFullExplanation}
                  onResetSession={handleResetSession}
                  onOpenQuizForProblem={(prob) => {
                    setQuizPrefillTopic(prob);
                    navigate("/quiz");
                  }}
                  onResumeSession={handleResumeSession}
                  loadingAction={loadingAction}
                  errorMessage={errorMessage}
                />
              }
            />
            <Route
              path="/quiz"
              element={
                <QuickQuizWorkspace
                  subject={subject}
                  grade={grade}
                  initialTopic={quizPrefillTopic}
                  onSubjectChange={setSubject}
                  onGradeChange={setGrade}
                  onQuizCompleted={handleQuizCompleted}
                />
              }
            />
            <Route
              path="/teacher"
              element={
                <TeacherStudioWorkspace
                  subject={subject}
                  grade={grade}
                  onSubjectChange={setSubject}
                  onGradeChange={setGrade}
                  isSignedIn={Boolean(user)}
                  onSaveMaterial={handleSaveTeacherMaterial}
                  onPackageGenerated={(title) =>
                    showToast("სასწავლო პაკეტი მზადაა!", `შეიქმნა გაკვეთილის მასალა: „${title}“`)
                  }
                />
              }
            />
            <Route
              path="/progress"
              element={
                <ProtectedRoute>
                  <ProgressDashboard
                    profile={user}
                    sessions={sessions}
                    quizResults={quizResults}
                    teacherMaterials={teacherMaterials}
                    isLoadingData={isDashboardLoading}
                    dataError={dashboardError}
                    onRetryLoad={loadCloudData}
                    onResumeSession={handleResumeSession}
                    onCreateSession={handleCreateSession}
                    onUpdateSession={handleUpdateSession}
                    onUpdateMaterial={handleUpdateMaterial}
                    onDeleteRecord={handleDeleteRecord}
                  />
                </ProtectedRoute>
              }
            />
            <Route
              path="/login"
              element={<AuthPage mode="login" onSuccessToast={showToast} />}
            />
            <Route
              path="/register"
              element={<AuthPage mode="register" onSuccessToast={showToast} />}
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </main>

      <Footer />

      <CheerPopup
        cheer={cheer}
        onDismiss={() => setCheer(null)}
        onLaunchQuiz={
          problemText
            ? () => {
                setQuizPrefillTopic(problemText);
                navigate("/quiz");
              }
            : undefined
        }
      />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </BrowserRouter>
  );
}
