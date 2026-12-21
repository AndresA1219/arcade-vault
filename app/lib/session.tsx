"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

// Sesión mock (solo navegador). Se reemplaza por autenticación real más adelante.
export type SessionUser = { name: string }; // MAYÚSCULAS, máx. 10 caracteres

type SessionContextValue = {
  user: SessionUser | null;
  login: (user: SessionUser | null) => void;
  signOut: () => void;
};

const KEY = "av_user";

const SessionContext = createContext<SessionContextValue | null>(null);

function readUser(): SessionUser | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof (parsed as SessionUser).name === "string"
    ) {
      return { name: (parsed as SessionUser).name };
    }
    return null;
  } catch {
    return null;
  }
}

function writeUser(user: SessionUser | null): void {
  try {
    if (user) localStorage.setItem(KEY, JSON.stringify(user));
    else localStorage.removeItem(KEY);
  } catch {
    // localStorage bloqueado: la sesión vive solo en memoria.
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  // El primer render siempre es "sin sesión" para evitar errores de hidratación.
  const [user, setUser] = useState<SessionUser | null>(null);

  useEffect(() => {
    // Leer localStorage solo tras montar.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUser(readUser());
  }, []);

  const login = useCallback((next: SessionUser | null) => {
    setUser(next);
    writeUser(next);
  }, []);

  const signOut = useCallback(() => {
    setUser(null);
    writeUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, login, signOut }),
    [user, login, signOut],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession debe usarse dentro de <SessionProvider>");
  return ctx;
}
