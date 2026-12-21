import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2, Lock } from "lucide-react";
import { useAuth } from "../context/AuthContext";

interface ProtectedRouteProps {
  children: ReactNode;
}

/**
 * Protects private routes so only JWT-authenticated users can access them.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user, authReady } = useAuth();
  const location = useLocation();

  if (!authReady) {
    return (
      <div className="max-w-lg mx-auto py-16 flex flex-col items-center justify-center gap-3 text-slate-600 dark:text-slate-300">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        <span className="text-sm font-medium">მოწმდება ავტორიზაცია...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname,
          notice: "ამ გვერდის სანახავად გთხოვთ გაიაროთ ავტორიზაცია.",
        }}
      />
    );
  }

  return (
    <>
      <span className="sr-only">
        <Lock />
      </span>
      {children}
    </>
  );
}
