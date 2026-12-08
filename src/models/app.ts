export type Role = "admin" | "guru" | "kepsek" | "ortu";
export type Page =
  | "dashboard"
  | "students"
  | "teachers"
  | "classes"
  | "subjects"
  | "assignments"
  | "academicYears"
  | "parents"
  | "grades"
  | "attendance"
  | "achievements"
  | "tahfidz"
  | "monitoring"
  | "reports"
  | "security"
  | "help"
  | "dashboard-ortu"
  | "nilai-anak"
  | "kehadiran-anak"
  | "prestasi-anak"
  | "catatan-anak"
  | "tahfidz-anak"
  | "rapor-anak"
  | "notifikasi";
export type Student = {
  id: string;
  nis: string;
  name: string;
  className: string;
  classId?: string;
  gender?: string;
  birthDate?: string;
  address?: string;
  parentName?: string;
  phone?: string;
  status: string;
  current: number;
  previous: number;
  attendance: number;
  achievements: number;
};
export type Achievement = {
  id: number | string;
  student: string;
  name: string;
  field: string;
  level: string;
  date: string;
  result: string;
  status: "Menunggu Verifikasi" | "Perlu Revisi" | "Terverifikasi";
  note?: string;
  evidence?: string[];
};
export type Toast = { type: "success" | "error"; message: string } | null;

export const pages: Page[] = [
  "dashboard",
  "students",
  "teachers",
  "classes",
  "subjects",
  "assignments",
  "academicYears",
  "parents",
  "grades",
  "attendance",
  "achievements",
  "tahfidz",
  "monitoring",
  "reports",
  "security",
  "help",
  "dashboard-ortu",
  "nilai-anak",
  "kehadiran-anak",
  "prestasi-anak",
  "catatan-anak",
  "tahfidz-anak",
  "rapor-anak",
  "notifikasi",
];

export const pageLabels: Record<Page, string> = {
  dashboard: "Dashboard",
  students: "Siswa",
  teachers: "Guru dan Akun",
  classes: "Kelas",
  subjects: "Mata Pelajaran",
  assignments: "Penugasan Guru",
  academicYears: "Tahun Ajaran & Semester",
  parents: "Akun Orang Tua & Wali",
  grades: "Nilai Akademik",
  attendance: "Kehadiran",
  achievements: "Prestasi",
  tahfidz: "Tahfidz Al-Qur'an",
  monitoring: "Monitoring Siswa",
  reports: "Laporan",
  security: "Akun dan Keamanan",
  help: "Bantuan",
  "dashboard-ortu": "Beranda Orang Tua",
  "nilai-anak": "Nilai Anak",
  "kehadiran-anak": "Kehadiran Anak",
  "prestasi-anak": "Prestasi Anak",
  "catatan-anak": "Catatan Guru",
  "tahfidz-anak": "Tahfidz Anak",
  "rapor-anak": "Rapor Anak",
  notifikasi: "Notifikasi",
};

export function getPageLabel(page: Page, role?: Role): string {
  if (page === "students" && role === "guru") return "Siswa Saya";
  return pageLabels[page];
}

/** Mapping dari Page key ke URL path yang digunakan BrowserRouter */
export const pageToPath: Record<Page, string> = {
  dashboard: "/dashboard",
  students: "/students",
  teachers: "/master/teachers",
  classes: "/master/classes",
  subjects: "/master/subjects",
  assignments: "/master/assignments",
  academicYears: "/master/academic-years",
  parents: "/master/parents",
  grades: "/grades",
  attendance: "/attendance",
  achievements: "/achievements",
  tahfidz: "/tahfidz",
  monitoring: "/monitoring",
  reports: "/reports",
  security: "/security",
  help: "/help",
  "dashboard-ortu": "/ortu/dashboard",
  "nilai-anak": "/ortu/nilai",
  "kehadiran-anak": "/ortu/kehadiran",
  "prestasi-anak": "/ortu/prestasi",
  "catatan-anak": "/ortu/catatan",
  "tahfidz-anak": "/ortu/tahfidz",
  "rapor-anak": "/ortu/rapor",
  notifikasi: "/notifikasi",
};

/** Kebalikan: URL path → Page key */
export const pathToPage: Record<string, Page> = Object.fromEntries(
  Object.entries(pageToPath).map(([page, path]) => [path, page as Page])
) as Record<string, Page>;

export const rolePages: Record<Role, Page[]> = {
  admin: [
    "dashboard",
    "students",
    "teachers",
    "classes",
    "subjects",
    "assignments",
    "academicYears",
    "parents",
    "achievements",
    "tahfidz",
    "monitoring",
    "reports",
    "security",
    "help",
  ],
  guru: ["dashboard", "students", "grades", "attendance", "achievements", "tahfidz", "monitoring", "reports", "security", "help"],
  kepsek: ["dashboard", "grades", "monitoring", "achievements", "tahfidz", "reports", "security", "help"],
  ortu: ["dashboard-ortu", "nilai-anak", "kehadiran-anak", "prestasi-anak", "catatan-anak", "tahfidz-anak", "rapor-anak", "notifikasi"],
};

export function canAccessPage(role: Role, page: Page): boolean {
  return rolePages[role].includes(page);
}
