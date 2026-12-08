import { Navigate, Outlet } from "react-router-dom";
import type { Role } from "../models/app";

/**
 * Membungkus rute-rute yang memerlukan autentikasi.
 * Jika `role` null (belum login / token tidak valid), redirect ke /login.
 * `isChecking` mencegah redirect prematur saat token sedang divalidasi ke server.
 */
export function ProtectedRoute({
  role,
  isChecking,
}: {
  role: Role | null;
  isChecking: boolean;
}) {
  if (isChecking) {
    return (
      <div className="auth-loading" role="status" aria-label="Memeriksa sesi">
        <div className="auth-loading-card">
          <img className="brand-logo" src="/sdit.png" alt="SIMPATIK" />
          <div className="auth-loading-spinner" aria-hidden="true" />
          <span>Memuat ruang kerja...</span>
        </div>
      </div>
    );
  }

  if (!role) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}
