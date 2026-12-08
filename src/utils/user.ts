import type { Role } from "../models/app";

export type SessionUser = {
  id?: string;
  name?: string;
  email?: string;
  role?: "ADMIN" | "GURU" | "KEPSEK" | "ORANG_TUA";
  mustChangePassword?: boolean;
};

export function mapApiRoleToRole(apiRole?: string): Role {
  if (apiRole === "ADMIN") return "admin";
  if (apiRole === "KEPSEK") return "kepsek";
  if (apiRole === "ORANG_TUA") return "ortu";
  return "guru";
}

/** Mengembalikan label peran berbahasa Indonesia yang baku. */
export function getRoleLabel(role: Role): string {
  if (role === "admin") return "Administrator";
  if (role === "kepsek") return "Kepala Sekolah";
  if (role === "ortu") return "Orang Tua / Wali";
  return "Guru";
}

/** Membaca objek user tersimpan dari localStorage secara aman. */
export function readStoredUser(): SessionUser | null {
  try {
    const raw = localStorage.getItem("user");
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as SessionUser) : null;
  } catch {
    return null;
  }
}

/** Mengembalikan nama lengkap pengguna atau fallback ke label peran. */
export function getUserDisplayName(user: SessionUser | null, role: Role): string {
  const trimmed = user?.name?.trim();
  return trimmed || getRoleLabel(role);
}

/** Mengembalikan nama depan pengguna untuk sapaan tanpa gelar buatan. */
export function getUserFirstName(user: SessionUser | null, role: Role): string {
  const trimmed = user?.name?.trim();
  if (!trimmed) return getRoleLabel(role);
  return trimmed.split(/\s+/)[0] || getRoleLabel(role);
}

/** Membentuk inisial 2 huruf dari dua kata pertama nama pengguna. */
export function getUserInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return "US";
}

/** Mengambil username dari email akun tanpa menampilkan domain email lengkap. */
export function getUserUsername(user: SessionUser | null): string {
  const email = user?.email?.trim();
  if (!email) return "–";
  const atIndex = email.indexOf("@");
  return atIndex > 0 ? email.slice(0, atIndex) : email;
}
