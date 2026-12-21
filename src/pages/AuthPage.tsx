import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2, LogIn, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { GRADES, type GradeId } from "../types";
import { NabijiMascot } from "../components/NabijiMascot";

interface AuthPageProps {
  mode: "login" | "register";
  onSuccessToast?: (title: string, message: string) => void;
}

export function AuthPage({ mode, onSuccessToast }: AuthPageProps) {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { from?: string; notice?: string } | null;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"student" | "teacher">("student");
  const [grade, setGrade] = useState<GradeId>("9");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (user) {
    return <Navigate to={state?.from || "/progress"} replace />;
  }

  const isRegister = mode === "register";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    if (isRegister && name.trim().length < 2) {
      setError("გთხოვთ შეიყვანოთ სახელი (მინიმუმ 2 სიმბოლო).");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("გთხოვთ შეიყვანოთ ვალიდური ელფოსტა.");
      return;
    }
    if (password.length < 6) {
      setError("პაროლი უნდა შეიცავდეს მინიმუმ 6 სიმბოლოს.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (isRegister) {
        const created = await register({
          name: name.trim(),
          email: cleanEmail,
          password,
          role,
          grade,
        });
        setSuccessMsg("ანგარიში წარმატებით შეიქმნა!");
        onSuccessToast?.("მოგესალმები!", `წარმატებით დარეგისტრირდი, ${created.displayName}!`);
      } else {
        const signedIn = await login(cleanEmail, password);
        setSuccessMsg("ავტორიზაცია წარმატებულია!");
        onSuccessToast?.("კეთილი იყოს დაბრუნება!", `სასიამოვნო სწავლას გისურვებ, ${signedIn.displayName}!`);
      }
      navigate(state?.from || "/progress", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "მოთხოვნა ვერ შესრულდა.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-2 sm:py-4 animate-nabiji-pop">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-8 space-y-5 sm:space-y-6 shadow-sm">
        <div className="flex items-center gap-3.5">
          <NabijiMascot mood={isSubmitting ? "thinking" : "cheering"} size="sm" />
          <div className="space-y-0.5">
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
              {isRegister ? "ანგარიშის შექმნა" : "სისტემაში შესვლა"}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isRegister
                ? "შეინახე ამოცანები, ქვიზები და შენი პროგრესი MongoDB-ში"
                : "შედი შენს ანგარიშში პროგრესისა და ჩანაწერების სამართავად"}
            </p>
          </div>
        </div>

        {state?.notice && !error && (
          <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl px-4 py-3 text-xs font-medium text-blue-800 dark:text-blue-200">
            {state.notice}
          </div>
        )}

        {error && (
          <div className="animate-nabiji-shake bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs font-medium text-red-800 dark:text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="animate-nabiji-pop bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl px-4 py-3 flex items-center gap-2 text-xs font-medium text-emerald-800 dark:text-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label
                htmlFor="auth-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                სახელი და გვარი
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="მაგ: გიორგი ბერიძე"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              ელფოსტა
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 px-3.5 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              პაროლი {isRegister && <span className="text-slate-400">(მინ. 6 სიმბოლო)</span>}
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 pl-3.5 pr-11 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:bg-white dark:focus:bg-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                aria-label={showPassword ? "პაროლის დამალვა" : "პაროლის ჩვენება"}
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {isRegister && (
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="auth-role"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  სტატუსი
                </label>
                <select
                  id="auth-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value === "teacher" ? "teacher" : "student")}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100"
                >
                  <option value="student">მოსწავლე</option>
                  <option value="teacher">მასწავლებელი</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="auth-grade"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  კლასი
                </label>
                <select
                  id="auth-grade"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value as GradeId)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-base sm:text-sm text-slate-900 dark:text-slate-100"
                >
                  {GRADES.map((g) => (
                    <option key={g} value={g}>
                      მე-{g} კლასი
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="nabiji-press nabiji-shimmer-sweep w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                იგზავნება...
              </>
            ) : isRegister ? (
              <>
                <UserPlus className="w-4 h-4" />
                რეგისტრაცია
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                შესვლა
              </>
            )}
          </button>
        </form>

        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-center text-xs text-slate-600 dark:text-slate-400">
          {isRegister ? (
            <>
              უკვე გაქვს ანგარიში?{" "}
              <Link
                to="/login"
                state={state}
                className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                შესვლა
              </Link>
            </>
          ) : (
            <>
              ჯერ არ გაქვს ანგარიში?{" "}
              <Link
                to="/register"
                state={state}
                className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                შექმენი უფასოდ
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
