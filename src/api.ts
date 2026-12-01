const API_URL = import.meta.env.VITE_API_URL || "http://localhost:4000/api";

type ApiResponse<T> = {
  success: boolean;
  data: T;
  error?: { message?: string };
};

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("token");
  const headers = new Headers(init.headers);
  if (!(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  try {
    const response = await fetch(`${API_URL}${path}`, { ...init, headers });
    const contentType = response.headers.get("content-type");
    let body: any;
    if (contentType && contentType.includes("application/json")) {
      body = await response.json();
    } else {
      const text = await response.text();
      if (!response.ok) {
        throw new Error(`Server mengembalikan error (${response.status}): ${text || response.statusText}`);
      }
      return text as unknown as T;
    }

    if (!response.ok || !body.success) {
      throw new Error(body?.error?.message || "Permintaan ke server gagal");
    }
    return body.data;
  } catch (err: any) {
    if (err.name === "TypeError" && err.message.includes("fetch")) {
      throw new Error("Gagal terhubung ke server backend (port 4000). Pastikan backend sedang berjalan.");
    }
    throw err;
  }
}

export type ApiStudent = {
  id: string;
  nis: string;
  nama: string;
  kelas?: { id: string; nama: string } | null;
  kelasId?: string | null;
  jenisKelamin?: string;
  tanggalLahir?: string;
  alamat?: string;
  namaOrangTua?: string;
  noTelepon?: string;
};

export type ApiTeacher = {
  id: string;
  nip: string;
  nama: string;
  alamat?: string | null;
  noTelepon?: string | null;
  user?: { id: string; name: string; email: string; role: "GURU" | "ADMIN"; isActive: boolean } | null;
  penugasan?: { id: string; kelas?: { id: string; nama: string } | null; mapel?: { id: string; nama: string } }[];
};

export type ApiAchievement = {
  id: string;
  judul: string;
  bidang: string;
  tingkat: string;
  peringkat?: string | null;
  tanggalPerolehan: string;
  statusVerifikasi: "PENDING" | "DIVERIFIKASI" | "DITOLAK";
  siswa?: { nama: string } | null;
  siswaId?: string;
  bukti?: { id: string; namaFileAsli: string; ukuranByte: number; mimeType: string }[];
  catatanVerifikasi?: string | null;
};

export type ApiClass = {
  id: string;
  nama: string;
  tingkat: number;
  tahunAjaran: string;
  waliKelasId?: string | null;
  waliKelas?: { id: string; nama: string } | null;
  _count?: { siswa: number; penugasan: number };
};

export type ApiSubject = {
  id: string;
  kode: string;
  nama: string;
  kkm: number;
};

export type ApiAssignment = {
  id: string;
  guruId: string;
  kelasId?: string | null;
  mataPelajaranId: string;
  guru: { id: string; nama: string };
  kelas?: { id: string; nama: string } | null;
  mapel: { id: string; kode: string; nama: string };
};

export type ApiGrade = {
  id: string;
  siswaId: string;
  mataPelajaranId: string;
  guruId: string;
  periode: string;
  jenis: string;
  pertemuan: number;
  nilai: number;
  siswa?: ApiStudent;
  mapel?: ApiSubject;
};

export type ApiAttendance = {
  id: string;
  siswaId: string;
  mataPelajaranId: string;
  guruId: string;
  tanggal: string;
  status: "HADIR" | "SAKIT" | "IZIN" | "ALPA";
  keterangan?: string | null;
  siswa?: ApiStudent;
};

export type ApiMonitoringIndicator = {
  siswaId: string;
  nama: string;
  rataRata: number;
  kehadiran: number;
  status: "BAIK" | "PERHATIAN" | "KRITIS";
};

export type ApiMatrixReportItem = {
  id: string;
  nama: string;
  nis: string;
  kelas: string;
  kelasId?: string | null;
  nilaiMapel: Record<string, number>;
  rataRata: number;
  statusKetuntasan: string;
};

export const api = {
  login: async (email: string, password: string) => {
    const res = await request<{ accessToken: string; user: { id: string; role: "ADMIN" | "GURU" | "KEPSEK"; name: string; email: string } }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (res?.accessToken) {
      localStorage.setItem("token", res.accessToken);
    }
    return res;
  },
  me: () => request<{ id: string; name: string; role: "ADMIN" | "GURU" | "KEPSEK"; email: string }>("/auth/me"),
  logout: async () => {
    try {
      await request<null>("/auth/logout", { method: "POST" });
    } catch {}
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("simpatik_role");
  },
  changePassword: (oldPassword: string, newPassword: string) =>
    request<null>("/auth/change-password", {
      method: "PUT",
      body: JSON.stringify({ oldPassword, newPassword }),
    }),

  // Siswa
  students: (search = "", kelasId?: string) => {
    const params = new URLSearchParams({ limit: "100" });
    if (search) params.set("search", search);
    if (kelasId) params.set("kelasId", kelasId);
    return request<ApiStudent[]>(`/siswa?${params.toString()}`);
  },
  studentDetail: (id: string) => request<ApiStudent>(`/siswa/${id}`),
  createStudent: (data: Record<string, unknown>) =>
    request<ApiStudent>("/siswa", { method: "POST", body: JSON.stringify(data) }),
  updateStudent: (id: string, data: Record<string, unknown>) =>
    request<ApiStudent>(`/siswa/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteStudent: (id: string) => request<null>(`/siswa/${id}`, { method: "DELETE" }),

  // Kelas & Mapel
  classes: () => request<ApiClass[]>("/kelas"),
  classDetail: (id: string) => request<ApiClass & { siswa?: ApiStudent[] }> (`/kelas/${id}`),
  createClass: (data: { nama: string; tingkat: number; tahunAjaran: string; waliKelasId?: string | null }) =>
    request<ApiClass>("/kelas", { method: "POST", body: JSON.stringify(data) }),
  updateClass: (id: string, data: { nama: string; tingkat: number; tahunAjaran: string; waliKelasId?: string | null }) =>
    request<ApiClass>(`/kelas/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteClass: (id: string) => request<null>(`/kelas/${id}`, { method: "DELETE" }),
  teachers: () => request<ApiTeacher[]>("/guru?limit=100"),
  teacherDetail: (id: string) => request<ApiTeacher>(`/guru/${id}`),
  createTeacher: (data: { nip: string; nama: string; alamat?: string; noTelepon?: string; email: string; password: string }) =>
    request<ApiTeacher>("/guru", { method: "POST", body: JSON.stringify(data) }),
  updateTeacher: (id: string, data: { nip: string; nama: string; alamat?: string; noTelepon?: string }) =>
    request<ApiTeacher>(`/guru/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteTeacher: (id: string) => request<null>(`/guru/${id}`, { method: "DELETE" }),
  subjects: () => request<ApiSubject[]>("/mata-pelajaran"),
  subjectDetail: (id: string) => request<ApiSubject>(`/mata-pelajaran/${id}`),
  createSubject: (data: { kode: string; nama: string; kkm: number }) =>
    request<ApiSubject>("/mata-pelajaran", { method: "POST", body: JSON.stringify(data) }),
  updateSubject: (id: string, data: { kode: string; nama: string; kkm: number }) =>
    request<ApiSubject>(`/mata-pelajaran/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteSubject: (id: string) => request<null>(`/mata-pelajaran/${id}`, { method: "DELETE" }),
  assignments: () => request<ApiAssignment[]>("/penugasan"),
  createAssignment: (data: { guruId: string; kelasId?: string | null; mataPelajaranId: string }) =>
    request<ApiAssignment>("/penugasan", { method: "POST", body: JSON.stringify(data) }),
  deleteAssignment: (id: string) => request<null>(`/penugasan/${id}`, { method: "DELETE" }),

  createAchievement: (data: { siswaId: string; judul: string; bidang: string; tingkat: string; peringkat?: string; tanggalPerolehan: string; penyelenggara?: string }) =>
    request<ApiAchievement>("/prestasi", { method: "POST", body: JSON.stringify(data) }),
  verifyAchievement: (id: string, status: "DIVERIFIKASI" | "DITOLAK", catatanVerifikasi?: string) =>
    request<ApiAchievement>(`/prestasi/${id}/verifikasi`, { method: "PATCH", body: JSON.stringify({ status, catatanVerifikasi }) }),
  uploadAchievementEvidence: (id: string, file: File) => {
    const body = new FormData();
    body.append("file", file);
    return request<{ id: string; namaFileAsli: string }>(`/prestasi/${id}/bukti`, { method: "POST", body });
  },

  // Nilai
  grades: (params: { kelasId?: string; mataPelajaranId?: string; periode?: string; jenisNilai?: string; siswaId?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.kelasId) query.set("kelasId", params.kelasId);
    if (params.mataPelajaranId) query.set("mataPelajaranId", params.mataPelajaranId);
    if (params.periode) query.set("periode", params.periode);
    if (params.jenisNilai) query.set("jenisNilai", params.jenisNilai);
    if (params.siswaId) query.set("siswaId", params.siswaId);
    return request<ApiGrade[]>(`/nilai?${query.toString()}`);
  },
  saveGrade: (data: { siswaId: string; mataPelajaranId: string; periode?: string; jenisNilai: string; nilai: number; pertemuan?: number }) =>
    request<ApiGrade>("/nilai", { method: "POST", body: JSON.stringify(data) }),
  saveGradeBatch: (items: any[]) =>
    request<ApiGrade[]>("/nilai/batch", { method: "POST", body: JSON.stringify({ items }) }),
  updateGrade: (id: string, nilai: number) =>
    request<ApiGrade>(`/nilai/${id}`, { method: "PUT", body: JSON.stringify({ nilai }) }),
  averageGrade: (siswaId: string, periode?: string) => {
    const query = new URLSearchParams({ siswaId });
    if (periode) query.set("periode", periode);
    return request<{ perMapel: { mataPelajaranId: string; rataRata: number }[]; keseluruhan: number }>(`/nilai/rata-rata?${query.toString()}`);
  },
  gradeProgress: (siswaId: string, mataPelajaranId: string) =>
    request<ApiGrade[]>(`/nilai/perkembangan?siswaId=${siswaId}&mataPelajaranId=${mataPelajaranId}`),

  // Kehadiran
  attendance: (params: { kelasId?: string; mataPelajaranId?: string; tanggal?: string; siswaId?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.kelasId) query.set("kelasId", params.kelasId);
    if (params.mataPelajaranId) query.set("mataPelajaranId", params.mataPelajaranId);
    if (params.tanggal) query.set("tanggal", params.tanggal);
    if (params.siswaId) query.set("siswaId", params.siswaId);
    return request<ApiAttendance[]>(`/kehadiran?${query.toString()}`);
  },
  saveAttendance: (data: { siswaId: string; mataPelajaranId: string; tanggal: string; status: string; keterangan?: string }) =>
    request<ApiAttendance>("/kehadiran", { method: "POST", body: JSON.stringify(data) }),
  saveAttendanceBatch: (items: any[]) =>
    request<ApiAttendance[]>("/kehadiran/batch", { method: "POST", body: JSON.stringify({ items }) }),
  attendancePercentage: (siswaId: string, mataPelajaranId?: string) => {
    const query = new URLSearchParams({ siswaId });
    if (mataPelajaranId) query.set("mataPelajaranId", mataPelajaranId);
    return request<{ persentase: number; total: number; hadir: number }>(`/kehadiran/persentase?${query.toString()}`);
  },
  attendanceHistory: (siswaId: string) =>
    request<ApiAttendance[]>(`/kehadiran/riwayat?siswaId=${siswaId}`),
  attendanceWarnings: () => request<{ siswa: ApiStudent; persentase: number }[]>("/kehadiran/peringatan"),

  // Prestasi
  achievements: (params: { siswaId?: string; bidang?: string; tingkat?: string; status?: string } = {}) => {
    const query = new URLSearchParams({ limit: "100" });
    if (params.siswaId) query.set("siswaId", params.siswaId);
    if (params.bidang) query.set("bidang", params.bidang);
    if (params.tingkat) query.set("tingkat", params.tingkat);
    if (params.status) query.set("status", params.status);
    return request<ApiAchievement[]>(`/prestasi?${query.toString()}`);
  },

  // Catatan Perkembangan
  notes: (siswaId?: string) => {
    const query = siswaId ? `?siswaId=${siswaId}` : "";
    return request<any[]>(`/catatan-perkembangan${query}`);
  },

  // Monitoring
  monitoringStudent: (id: string) => request<{ nilai: any[]; kehadiran: any[]; prestasi: any[] }>(`/monitoring/siswa/${id}`),
  monitoringIndicators: (params: { kelasId?: string; periode?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.kelasId) query.set("kelasId", params.kelasId);
    if (params.periode) query.set("periode", params.periode);
    return request<ApiMonitoringIndicator[]>(`/monitoring/indikator?${query.toString()}`);
  },
  monitoringDrops: (periode?: string) => {
    const query = periode ? `?periode=${encodeURIComponent(periode)}` : "";
    return request<{ siswaId: string; nama: string; penurunan: number }[]>(`/monitoring/penurunan${query}`);
  },
  monitoringLowAttendance: () => request<{ siswa: ApiStudent; persentase: number }[]>("/monitoring/kehadiran-rendah"),
  monitoringTrends: (siswaId: string) => request<{ nilai: any[]; kehadiran: any[] }>(`/monitoring/tren?siswaId=${siswaId}`),

  // Dashboard
  adminDashboard: () => request<{ siswa: number; guru: number; kelas: number; prestasi: number; prestasiPending: number }>("/dashboard/admin"),
  teacherDashboard: () => request<{ kelasDiampu: number; mapel: number; siswa: number }>("/dashboard/guru"),
  dashboardStats: (params: { kelasId?: string; periode?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.kelasId) query.set("kelasId", params.kelasId);
    if (params.periode) query.set("periode", params.periode);
    return request<{ labels: string[]; nilai: number[] }>(`/dashboard/statistik?${query.toString()}`);
  },

  // Laporan
  reportStudents: (format = "json") => request<any>(`/laporan/siswa?format=${format}`),
  reportGrades: (format = "json") => request<any>(`/laporan/nilai?format=${format}`),
  reportAttendance: (format = "json") => request<any>(`/laporan/kehadiran?format=${format}`),
  reportAchievements: (format = "json") => request<any>(`/laporan/prestasi?format=${format}`),
  reportMatrix: (kelasId?: string, periode?: string) => {
    const params = new URLSearchParams({ mode: "matrix" });
    if (kelasId) params.set("kelasId", kelasId);
    if (periode) params.set("periode", periode);
    return request<ApiMatrixReportItem[]>(`/laporan/nilai?${params.toString()}`);
  },
  downloadReportPdf: async (siswaId: string, periode?: string) => {
    const token = localStorage.getItem("token");
    const url = `${API_URL}/laporan/pdf/rapor/${siswaId}${periode ? `?periode=${encodeURIComponent(periode)}` : ""}`;
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error("Gagal mengunduh rapor PDF dari server.");
    }
    const blob = await res.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = `Rapor-Resmi-${siswaId}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(blobUrl);
  },
};
