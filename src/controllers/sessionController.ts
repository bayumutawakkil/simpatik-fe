import { useEffect, useState } from "react";
import { api } from "../api";
import type { Role } from "../models/app";
import { mapApiRoleToRole, readStoredUser, type SessionUser } from "../utils/user";

export function useSession() {
  const [role, setRole] = useState<Role | null>(null);
  const [user, setUser] = useState<SessionUser | null>(() => readStoredUser());
  // true selama token sedang divalidasi ke /auth/me
  const [isChecking, setIsChecking] = useState(() => !!localStorage.getItem("token"));

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      setIsChecking(false);
      return;
    }

    api
      .me()
      .then((fetchedUser) => {
        localStorage.setItem("user", JSON.stringify(fetchedUser));
        setUser(fetchedUser);
        setRole(mapApiRoleToRole(fetchedUser.role));
      })
      .catch(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        setUser(null);
      })
      .finally(() => setIsChecking(false));

    const onExpired = () => {
      setRole(null);
      setUser(null);
      setIsChecking(false);
    };
    window.addEventListener("simpatik:session-expired", onExpired);
    return () => window.removeEventListener("simpatik:session-expired", onExpired);
  }, []);

  const login = (nextRole: Role, nextUser?: SessionUser) => {
    setRole(nextRole);
    setUser(nextUser ?? readStoredUser());
  };

  const logout = () => {
    const token = localStorage.getItem("token");
    if (token) void api.logout().catch(() => undefined);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setRole(null);
    setUser(null);
  };

  return { role, user, isChecking, login, logout };
}
