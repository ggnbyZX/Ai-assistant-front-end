import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiError, apiGet, apiPatch, apiPost, getStoredToken, setStoredToken } from "../lib/api";
import type { GradeId, UserProfile } from "../types";

interface AuthResponse {
  token: string;
  user: UserProfile;
}

interface AuthContextValue {
  user: UserProfile | null;
  authReady: boolean;
  login: (email: string, password: string) => Promise<UserProfile>;
  register: (payload: {
    name: string;
    email: string;
    password: string;
    role: "student" | "teacher";
    grade: GradeId;
  }) => Promise<UserProfile>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  updateProfile: (updates: {
    name?: string;
    role?: "student" | "teacher";
    grade?: GradeId;
  }) => Promise<UserProfile>;
  patchLocalStats: (patch: Partial<Pick<UserProfile, "totalPoints" | "completedSessions" | "quizzesPassed">>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const refreshUser = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setAuthReady(true);
      return;
    }

    try {
      const data = await apiGet<{ user: UserProfile }>(
        "/api/auth/me",
        "სესიის შემოწმება ვერ მოხერხდა."
      );
      setUser(data.user);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setStoredToken(null);
        setUser(null);
      }
    } finally {
      setAuthReady(true);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<UserProfile> => {
    const data = await apiPost<AuthResponse>(
      "/api/auth/login",
      { email, password },
      "ავტორიზაცია ვერ შესრულდა."
    );
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
    role: "student" | "teacher";
    grade: GradeId;
  }): Promise<UserProfile> => {
    const data = await apiPost<AuthResponse>(
      "/api/auth/register",
      payload,
      "რეგისტრაცია ვერ შესრულდა."
    );
    setStoredToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
  };

  const updateProfile = async (updates: {
    name?: string;
    role?: "student" | "teacher";
    grade?: GradeId;
  }): Promise<UserProfile> => {
    const data = await apiPatch<{ user: UserProfile }>(
      "/api/auth/me",
      updates,
      "პროფილის განახლება ვერ მოხერხდა."
    );
    setUser(data.user);
    return data.user;
  };

  const patchLocalStats = (
    patch: Partial<Pick<UserProfile, "totalPoints" | "completedSessions" | "quizzesPassed">>
  ) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        login,
        register,
        logout,
        refreshUser,
        updateProfile,
        patchLocalStats,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
