import { Link, NavLink } from "react-router-dom";
import { BarChart3, Compass, ListChecks, Lock, LogIn, LogOut, Sparkles, UserPlus } from "lucide-react";
import type { UserProfile } from "../types";

interface NavbarProps {
  user: UserProfile | null;
  authReady: boolean;
  onLogout: () => void;
}

const NAV_ITEMS = [
  { to: "/", label: "ასისტენტი", mobileLabel: "ასისტენტი", icon: Compass, end: true },
  { to: "/quiz", label: "სწრაფი ქვიზი", mobileLabel: "ქვიზი", icon: ListChecks },
  { to: "/teacher", label: "მასწავლებლის სტუდია", mobileLabel: "სტუდია", icon: Sparkles },
  { to: "/progress", label: "ჩემი პროგრესი", mobileLabel: "პროგრესი", icon: BarChart3, protectedRoute: true },
];

export function Navbar({ user, authReady, onLogout }: NavbarProps) {
  return (
    <>
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Brand Wordmark + TBC Education Partner Logo */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 min-w-0">
            <Link
              to="/"
              className="nabiji-press text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap"
            >
              ნაბიჯი
            </Link>
            <span className="h-5 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
            <a
              href="https://www.tbceducation.ge/"
              target="_blank"
              rel="noopener noreferrer"
              title="თიბისი განათლება — tbceducation.ge"
              className="nabiji-press inline-flex items-center gap-1.5 px-1.5 sm:px-2 py-1 rounded-lg hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors shrink-0 min-h-[36px]"
            >
              <img
                src="/tbc-logo.png"
                alt="თიბისი განათლება"
                className="w-6 h-6 object-contain"
              />
              <span className="hidden xl:inline text-[11px] font-semibold text-sky-600 dark:text-sky-400 whitespace-nowrap">
                თიბისი განათლება
              </span>
            </a>
          </div>

          {/* Zone 2: Desktop React Router navigation links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `py-1.5 transition-colors whitespace-nowrap shrink-0 border-b-2 inline-flex items-center gap-1.5 ${
                    isActive
                      ? "text-blue-600 dark:text-blue-400 border-blue-600 dark:border-blue-400"
                      : "text-slate-600 dark:text-slate-300 border-transparent hover:text-slate-900 dark:hover:text-white"
                  }`
                }
              >
                <span>{item.label}</span>
                {item.protectedRoute && !user && (
                  <Lock className="w-3 h-3 text-slate-400" aria-hidden="true" />
                )}
              </NavLink>
            ))}
          </nav>

          {/* Zone 3: Auth Actions */}
          <div className="flex items-center gap-2 shrink-0">
            {!authReady ? (
              <span className="text-xs text-slate-400 whitespace-nowrap">...</span>
            ) : user ? (
              <button
                type="button"
                onClick={onLogout}
                title="გამოსვლა"
                className="nabiji-press inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 min-h-[40px] text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="max-w-[96px] sm:max-w-[130px] truncate">{user.displayName}</span>
                <LogOut className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="nabiji-press inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  შესვლა
                </Link>
                <Link
                  to="/register"
                  className="nabiji-press hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] text-xs font-semibold text-white bg-slate-900 dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-700 rounded-lg whitespace-nowrap shrink-0"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  რეგისტრაცია
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Bottom Tab Navigation Bar — Thumb-friendly native-app UX */}
      <nav
        aria-label="მობილური ნავიგაცია"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe shadow-[0_-4px_20px_-6px_rgba(15,23,42,0.12)] dark:shadow-[0_-4px_20px_-6px_rgba(2,6,23,0.65)]"
      >
        <div className="grid grid-cols-4 h-16 px-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative flex flex-col items-center justify-center gap-1 rounded-xl mx-0.5 my-1 text-[11px] font-semibold transition-all active:scale-95 ${
                    isActive
                      ? "text-blue-600 dark:text-blue-400 bg-blue-50/90 dark:bg-blue-950/50"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  }`
                }
              >
                <span className="relative">
                  <Icon className="w-5 h-5" />
                  {item.protectedRoute && !user && (
                    <Lock
                      className="w-2.5 h-2.5 absolute -top-1 -right-2 text-amber-500"
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span className="truncate max-w-full px-1 leading-none">{item.mobileLabel}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </>
  );
}
