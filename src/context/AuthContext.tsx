import React, { createContext, useContext, useState, useEffect } from "react";
import { type User } from "../data/mockData";
import { supabase } from "../services/supabaseClient";

export interface Prediction {
  matchId: string;
  scoreA: number | "";
  scoreB: number | "";
}

interface AuthContextType {
  user: User | null;
  login: (email: string, password: string) => Promise<"ok" | "unconfirmed" | "invalid">;
  register: (userData: RegisterUser) => Promise<{ success: boolean; pendingEmail?: string }>;
  confirmEmail: (email: string, code: string) => Promise<boolean>;
  resendConfirmation: (email: string) => Promise<boolean>;
  logout: () => void;
  updateUser: (updates: Partial<User>) => Promise<boolean>;
  userPredictions: Record<string, Prediction>;
  fetchUserPredictions: () => Promise<void>;
  saveUserPredictions: (predictions: Record<string, Prediction>) => Promise<boolean>;
  isLoading: boolean;
  isLoginModalOpen: boolean;
  openLoginModal: () => void;
  closeLoginModal: () => void;
}

export type RegisterUser = Omit<User, "id" | "role"> & { password: string };

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";
const TOKEN_KEY = "jogos_unisanta_token";

async function apiFetch(path: string, options: RequestInit = {}) {
  return fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
}

function decodeToken(token: string): User | null {
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    if (payload.exp && Date.now() / 1000 > payload.exp) return null;
    return {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
      name: payload.name,
      surname: payload.surname,
      preferredCourse: payload.preferredCourse,
      favoriteTeam: payload.favoriteTeam,
      avatar: payload.avatar,
    };
  } catch {
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [userPredictions, setUserPredictions] = useState<Record<string, Prediction>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      setIsLoading(false);
      return;
    }

    // Verifica token com o backend e obtém dados frescos do banco
    apiFetch("/api/auth/me", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.token) {
          localStorage.setItem(TOKEN_KEY, data.token);
          setUser(decodeToken(data.token));
        } else {
          localStorage.removeItem(TOKEN_KEY);
          setUser(null);
        }
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const fetchUserPredictions = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("predictions")
      .select("*")
      .eq("user_email", user.email);

    if (!error && data) {
      const preds: Record<string, Prediction> = {};
      data.forEach((p: any) => {
        preds[p.match_id] = {
          matchId: p.match_id,
          scoreA: p.score_a,
          scoreB: p.score_b,
        };
      });
      setUserPredictions(preds);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUserPredictions();
    } else {
      setUserPredictions({});
    }
  }, [user?.email]);

  const login = async (email: string, password: string): Promise<"ok" | "unconfirmed" | "invalid"> => {
    const res = await apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });

    if (res.status === 403) return "unconfirmed";
    if (!res.ok) return "invalid";

    const { token } = await res.json();
    localStorage.setItem(TOKEN_KEY, token);
    setUser(decodeToken(token));
    return "ok";
  };

  const register = async (userData: RegisterUser): Promise<{ success: boolean; pendingEmail?: string }> => {
    const res = await apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(userData),
    });

    if (!res.ok) return { success: false };
    const data = await res.json();
    return { success: true, pendingEmail: data.pendingEmail };
  };

  const confirmEmail = async (email: string, code: string): Promise<boolean> => {
    const res = await apiFetch("/api/auth/confirm", {
      method: "POST",
      body: JSON.stringify({ email, code }),
    });

    if (!res.ok) return false;

    const { token } = await res.json();
    localStorage.setItem(TOKEN_KEY, token);
    setUser(decodeToken(token));
    return true;
  };

  const resendConfirmation = async (email: string): Promise<boolean> => {
    const res = await apiFetch("/api/auth/resend", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
    return res.ok;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  };

  const updateUser = async (updates: Partial<User>): Promise<boolean> => {
    if (!user) return false;

    const dbUpdates: any = {};
    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.preferredCourse !== undefined) dbUpdates.preferredcourse = updates.preferredCourse;
    if (updates.favoriteTeam !== undefined) dbUpdates.favoriteteam = updates.favoriteTeam;

    const { error } = await supabase.from("users").update(dbUpdates).eq("email", user.email);
    if (error) return false;

    // Renova o token com os dados atualizados
    const token = localStorage.getItem(TOKEN_KEY);
    if (token) {
      const res = await apiFetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        localStorage.setItem(TOKEN_KEY, data.token);
        setUser(decodeToken(data.token));
        return true;
      }
    }

    // Fallback: atualiza só o estado local
    setUser({ ...user, ...updates });
    return true;
  };

  const saveUserPredictions = async (predictionsToSave: Record<string, Prediction>): Promise<boolean> => {
    if (!user) return false;

    const rows = Object.values(predictionsToSave).map((p) => ({
      user_email: user.email,
      match_id: p.matchId,
      score_a: p.scoreA === "" ? 0 : p.scoreA,
      score_b: p.scoreB === "" ? 0 : p.scoreB,
    }));

    if (rows.length === 0) return true;

    const { error } = await supabase
      .from("predictions")
      .upsert(rows, { onConflict: "user_email,match_id" });

    if (!error) {
      setUserPredictions((prev) => ({ ...prev, ...predictionsToSave }));
      return true;
    }
    console.error("Error saving predictions:", error);
    return false;
  };

  const openLoginModal = () => setIsLoginModalOpen(true);
  const closeLoginModal = () => setIsLoginModalOpen(false);

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        confirmEmail,
        resendConfirmation,
        logout,
        updateUser,
        isLoading,
        isLoginModalOpen,
        openLoginModal,
        closeLoginModal,
        userPredictions,
        fetchUserPredictions,
        saveUserPredictions,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
