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

export type ApiSemester = {
  id: string;
  tahunAjaranId: string;
  nama: "GANJIL" | "GENAP";
  isAktif: boolean;
  tahunAjaran?: { id: string; nama: string; tanggalMulai: string; tanggalSelesai: string };
};

export type ApiTahunAjaran = {
  id: string;
  nama: string;
  tanggalMulai: string;
  tanggalSelesai: string;
  semester?: ApiSemester[];
};

export type ApiBobotNilai = {
  id?: string;
  mataPelajaranId?: string | null;
  harian: number;
  tugas: number;
  uts: number;
  uas: number;
  mapel?: { id: string; kode: string; nama: string } | null;
};

export type ApiOrtuChild = {
  id: string;
  nis: string;
  nama: string;
  jenisKelamin?: string;
  hubungan: "AYAH" | "IBU" | "WALI";
  isPrimary: boolean;
  kelas?: { id: string; nama: string; tingkat: number; tahunAjaran: string } | null;
  waliKelas?: string | null;
  status: "BAIK" | "PERHATIAN" | "KRITIS";
};

export type ApiSurah = {
  id: number;
  nama: string;
  namaArab?: string;
  jumlahAyat: number;
  juzMulai: number;
};

export type ApiJuzBatas = {
  juz: number;
  surahMulai: number;
  ayatMulai: number;
  surahSelesai: number;
  ayatSelesai: number;
  totalAyat: number;
};

export type ApiSetoranTahfidz = {
  id: string;
  siswaId: string;
  guruId: string;
  semesterId: string;
  halaqahId?: string | null;
  tanggal: string;
  jenis: "ZIYADAH" | "MURAJAAH";
  surahMulaiId: number;
  surahMulaiNama?: string;
  ayatMulai: number;
  surahSelesaiId: number;
  surahSelesaiNama?: string;
  ayatSelesai: number;
  jumlahAyat: number;
  nilaiTajwid: number;
  nilaiMakhraj: number;
  nilaiKelancaran: number;
  nilaiAkhir: number;
  status: "LANCAR" | "PERLU_PERBAIKAN" | "ULANG";
  catatan?: string | null;
  siswa?: { id: string; nis: string; nama: string; kelas?: { id: string; nama: string } };
  guru?: { id: string; nama: string };
  surahMulai?: { id: number; nama: string };
  surahSelesai?: { id: number; nama: string };
  halaqah?: { id: string; nama: string } | null;
};

export type ApiHalaqah = {
  id: string;
  nama: string;
  muhafizId: string;
  semesterId: string;
  muhafiz?: { id: string; nama: string };
  anggota?: { siswaId: string; siswa: { id: string; nis: string; nama: string } }[];
};

export type ApiTargetTahfidz = {
  id: string;
  semesterId: string;
  kelasId?: string | null;
  siswaId?: string | null;
  targetAyat: number;
  keterangan?: string | null;
  kelas?: { id: string; nama: string } | null;
  siswa?: { id: string; nis: string; nama: string } | null;
};

export type ApiTahfidzJuzProgress = {
  juz: number;
  totalAyat: number;
  ayatHafal: number;
  persentase: number;
  status: "TUNTAS" | "SEBAGIAN" | "BELUM";
};

export type ApiTahfidzProgress = {
  siswa?: { id: string; nis: string; nama: string; kelas?: { id: string; nama: string } | null };
  totalAyat: number;
  totalAyatQuran: number;
  persentaseTotal: number;
  surahTuntas: number;
  juzTuntas: number;
  terakhirSetor: string | null;
  streakHari: number;
  perJuz: ApiTahfidzJuzProgress[];
  perSurah?: { surahId: number; nama: string; totalAyat: number; ayatHafal: number; persentase: number; tuntas: boolean }[];
  target?: { targetAyat: number; persentaseTarget: number; keterangan?: string | null } | null;
  riwayatTerakhir: ApiSetoranTahfidz[];
};

export type ApiOrtuSummary = {
  rataRataNilai: number;
  persentaseKehadiran: number;
  jumlahPrestasi: number;
  tahfidz: {
    totalAyat: number;
    juzTuntas: number;
    persentaseTotal: number;
    terakhirSetor: string | null;
    target?: { targetAyat: number; persentaseTarget: number } | null;
  } | null;
  raporTerbit: boolean;
  catatanTerbaru: { id: string; aspek: string; isi: string; tanggal: string }[];
};

export type ApiNotification = {
  id: string;
  userId: string;
  siswaId?: string | null;
  jenis: string;
  judul: string;
  isi: string;
  dibacaAt?: string | null;
  createdAt: string;
};

export type ApiNotificationPref = {
  jenis: string;
  label: string;
  aktif: boolean;
};

export type ApiUserItem = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "GURU" | "KEPSEK" | "ORANG_TUA";
  isActive: boolean;
  mustChangePassword?: boolean;
};

export const api = {
  login: async (email: string, password: string) => {
    const res = await request<{
      accessToken: string;
      user: { id: string; role: "ADMIN" | "GURU" | "KEPSEK" | "ORANG_TUA"; name: string; email: string; mustChangePassword?: boolean };
    }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    if (res?.accessToken) {
      localStorage.setItem("token", res.accessToken);
    }
    return res;
  },
  me: () =>
    request<{ id: string; name: string; role: "ADMIN" | "GURU" | "KEPSEK" | "ORANG_TUA"; email: string; mustChangePassword?: boolean }>(
      "/auth/me"
    ),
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
  grades: (params: { kelasId?: string; mataPelajaranId?: string; periode?: string; semesterId?: string; jenisNilai?: string; siswaId?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.kelasId) query.set("kelasId", params.kelasId);
    if (params.mataPelajaranId) query.set("mataPelajaranId", params.mataPelajaranId);
    if (params.semesterId) query.set("semesterId", params.semesterId);
    if (params.periode) query.set("periode", params.periode);
    if (params.jenisNilai) query.set("jenisNilai", params.jenisNilai);
    if (params.siswaId) query.set("siswaId", params.siswaId);
    return request<ApiGrade[]>(`/nilai?${query.toString()}`);
  },
  saveGrade: (data: { siswaId: string; mataPelajaranId: string; periode?: string; semesterId?: string; jenisNilai: string; nilai: number; pertemuan?: number }) =>
    request<ApiGrade>("/nilai", { method: "POST", body: JSON.stringify(data) }),
  saveGradeBatch: (items: any[]) =>
    request<ApiGrade[]>("/nilai/batch", { method: "POST", body: JSON.stringify({ items }) }),
  updateGrade: (id: string, nilai: number) =>
    request<ApiGrade>(`/nilai/${id}`, { method: "PUT", body: JSON.stringify({ nilai }) }),
  averageGrade: (siswaId: string, periode?: string, semesterId?: string) => {
    const query = new URLSearchParams({ siswaId });
    if (semesterId) query.set("semesterId", semesterId);
    if (periode) query.set("periode", periode);
    return request<{ perMapel: { mataPelajaranId: string; rataRata: number }[]; keseluruhan: number }>(`/nilai/rata-rata?${query.toString()}`);
  },
  gradeProgress: (siswaId: string, mataPelajaranId: string) =>
    request<ApiGrade[]>(`/nilai/perkembangan?siswaId=${siswaId}&mataPelajaranId=${mataPelajaranId}`),

  // Kehadiran
  attendance: (params: { kelasId?: string; mataPelajaranId?: string; tanggal?: string; semesterId?: string; siswaId?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.kelasId) query.set("kelasId", params.kelasId);
    if (params.mataPelajaranId) query.set("mataPelajaranId", params.mataPelajaranId);
    if (params.semesterId) query.set("semesterId", params.semesterId);
    if (params.tanggal) query.set("tanggal", params.tanggal);
    if (params.siswaId) query.set("siswaId", params.siswaId);
    return request<ApiAttendance[]>(`/kehadiran?${query.toString()}`);
  },
  saveAttendance: (data: { siswaId: string; mataPelajaranId: string; tanggal: string; status: string; keterangan?: string }) =>
    request<ApiAttendance>("/kehadiran", { method: "POST", body: JSON.stringify(data) }),
  saveAttendanceBatch: (items: any[]) =>
    request<ApiAttendance[]>("/kehadiran/batch", { method: "POST", body: JSON.stringify({ items }) }),
  updateAttendance: (id: string, data: { status: string; keterangan?: string }) =>
    request<ApiAttendance>(`/kehadiran/${id}`, { method: "PUT", body: JSON.stringify(data) }),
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
  monitoringIndicators: (params: { kelasId?: string; periode?: string; semesterId?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.kelasId) query.set("kelasId", params.kelasId);
    if (params.semesterId) query.set("semesterId", params.semesterId);
    if (params.periode) query.set("periode", params.periode);
    return request<ApiMonitoringIndicator[]>(`/monitoring/indikator?${query.toString()}`);
  },
  monitoringDrops: (periode?: string, semesterId?: string) => {
    const query = new URLSearchParams();
    if (semesterId) query.set("semesterId", semesterId);
    if (periode) query.set("periode", periode);
    const qs = query.toString();
    return request<{ siswaId: string; nama: string; penurunan: number }[]>(`/monitoring/penurunan${qs ? `?${qs}` : ""}`);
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
  reportMatrix: (kelasId?: string, periode?: string, semesterId?: string) => {
    const params = new URLSearchParams({ mode: "matrix" });
    if (kelasId) params.set("kelasId", kelasId);
    if (semesterId) params.set("semesterId", semesterId);
    if (periode) params.set("periode", periode);
    return request<ApiMatrixReportItem[]>(`/laporan/nilai?${params.toString()}`);
  },
  downloadReportPdf: async (siswaId: string, periode?: string, semesterId?: string) => {
    const token = localStorage.getItem("token");
    const params = new URLSearchParams();
    if (semesterId) params.set("semesterId", semesterId);
    if (periode) params.set("periode", periode);
    const qs = params.toString();
    const url = `${API_URL}/laporan/pdf/rapor/${siswaId}${qs ? `?${qs}` : ""}`;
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

  // Tahun Ajaran, Semester, Naik Kelas, Bobot Nilai
  academicYears: () => request<ApiTahunAjaran[]>("/tahun-ajaran"),
  createAcademicYear: (data: { nama: string; tanggalMulai: string; tanggalSelesai: string }) =>
    request<ApiTahunAjaran>("/tahun-ajaran", { method: "POST", body: JSON.stringify(data) }),
  updateAcademicYear: (id: string, data: { nama?: string; tanggalMulai?: string; tanggalSelesai?: string }) =>
    request<ApiTahunAjaran>(`/tahun-ajaran/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteAcademicYear: (id: string) => request<null>(`/tahun-ajaran/${id}`, { method: "DELETE" }),
  semesters: () => request<ApiSemester[]>("/semester"),
  activeSemester: () => request<ApiSemester>("/semester/aktif"),
  createSemester: (data: { tahunAjaranId: string; nama: "GANJIL" | "GENAP" }) =>
    request<ApiSemester>("/semester", { method: "POST", body: JSON.stringify(data) }),
  activateSemester: (id: string) =>
    request<ApiSemester>(`/semester/${id}/aktifkan`, { method: "POST" }),
  promoteStudents: (data: { siswaIds: string[]; targetKelasId: string; targetSemesterId: string }) =>
    request<{ totalDipindahkan: number }>("/riwayat-kelas/naik-kelas", { method: "POST", body: JSON.stringify(data) }),
  gradeWeights: () => request<{ defaultGlobal: ApiBobotNilai; items: ApiBobotNilai[] }>("/bobot-nilai"),
  saveGradeWeight: (data: { mataPelajaranId?: string | null; harian: number; tugas: number; uts: number; uas: number }) =>
    request<ApiBobotNilai>("/bobot-nilai", { method: "PUT", body: JSON.stringify(data) }),

  // Manajemen User & Wali Siswa (Admin)
  users: (role?: string) => request<ApiUserItem[]>(`/users${role ? `?role=${encodeURIComponent(role)}` : ""}`),
  createUser: (data: { name: string; email: string; password: string; role: string; mustChangePassword?: boolean }) =>
    request<ApiUserItem>("/users", { method: "POST", body: JSON.stringify(data) }),
  resetUserPassword: (id: string, newPassword: string) =>
    request<null>(`/users/${id}/reset-password`, { method: "POST", body: JSON.stringify({ newPassword }) }),
  studentWali: (siswaId: string) => request<any[]>(`/siswa/${siswaId}/wali`),
  createWaliSiswa: (data: { userId: string; siswaId: string; hubungan: "AYAH" | "IBU" | "WALI"; isPrimary?: boolean }) =>
    request<any>("/wali-siswa", { method: "POST", body: JSON.stringify(data) }),
  deleteWaliSiswa: (id: string) => request<null>(`/wali-siswa/${id}`, { method: "DELETE" }),
  importParentsCsv: (csv: string) =>
    request<{ totalDiproses: number; berhasil: any[]; akunBaru: any[]; gagal: any[] }>("/wali-siswa/import-csv", {
      method: "POST",
      body: JSON.stringify({ csv }),
    }),
  publishRapor: (siswaId: string, semesterId: string) =>
    request<any>(`/rapor/${siswaId}/${semesterId}/terbitkan`, { method: "POST" }),

  // Portal Orang Tua
  ortuChildren: () => request<ApiOrtuChild[]>("/ortu/anak"),
  ortuSummary: (siswaId: string, semesterId?: string) =>
    request<ApiOrtuSummary>(`/ortu/anak/${siswaId}/ringkasan${semesterId ? `?semesterId=${semesterId}` : ""}`),
  ortuGrades: (siswaId: string, semesterId?: string) =>
    request<{ perMapel: any[]; trenSemester: { semesterId: string; label: string; rataRata: number }[] }>(
      `/ortu/anak/${siswaId}/nilai${semesterId ? `?semesterId=${semesterId}` : ""}`
    ),
  ortuAttendance: (siswaId: string, semesterId?: string) =>
    request<{ rekap: { HADIR: number; SAKIT: number; IZIN: number; ALPA: number; total: number; persentase: number }; riwayat: any[] }>(
      `/ortu/anak/${siswaId}/kehadiran${semesterId ? `?semesterId=${semesterId}` : ""}`
    ),
  ortuAchievements: (siswaId: string) => request<any[]>(`/ortu/anak/${siswaId}/prestasi`),
  ortuNotes: (siswaId: string) => request<any[]>(`/ortu/anak/${siswaId}/catatan`),
  ortuTahfidz: (siswaId: string, semesterId?: string) =>
    request<ApiTahfidzProgress>(`/ortu/anak/${siswaId}/tahfidz${semesterId ? `?semesterId=${semesterId}` : ""}`),
  ortuDownloadRaporPdf: async (siswaId: string, semesterId: string) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/ortu/anak/${siswaId}/rapor/${semesterId}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      let msg = "Rapor belum diterbitkan atau gagal diunduh.";
      try {
        const j = await res.json();
        if (j?.error?.message) msg = j.error.message;
      } catch {}
      throw new Error(msg);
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

  // Tahfidz
  tahfidzSurah: () => request<ApiSurah[]>("/tahfidz/surah"),
  tahfidzJuz: () => request<ApiJuzBatas[]>("/tahfidz/juz"),
  tahfidzSetoran: (params: { siswaId?: string; halaqahId?: string; semesterId?: string; jenis?: string; status?: string } = {}) => {
    const query = new URLSearchParams();
    if (params.siswaId) query.set("siswaId", params.siswaId);
    if (params.halaqahId) query.set("halaqahId", params.halaqahId);
    if (params.semesterId) query.set("semesterId", params.semesterId);
    if (params.jenis) query.set("jenis", params.jenis);
    if (params.status) query.set("status", params.status);
    const qs = query.toString();
    return request<ApiSetoranTahfidz[]>(`/tahfidz/setoran${qs ? `?${qs}` : ""}`);
  },
  createTahfidzSetoran: (data: {
    siswaId: string;
    semesterId?: string;
    halaqahId?: string | null;
    guruId?: string;
    tanggal: string;
    jenis: "ZIYADAH" | "MURAJAAH";
    surahMulaiId: number;
    ayatMulai: number;
    surahSelesaiId: number;
    ayatSelesai: number;
    nilaiTajwid: number;
    nilaiMakhraj: number;
    nilaiKelancaran: number;
    status: "LANCAR" | "PERLU_PERBAIKAN" | "ULANG";
    catatan?: string | null;
  }) => request<ApiSetoranTahfidz>("/tahfidz/setoran", { method: "POST", body: JSON.stringify(data) }),
  updateTahfidzSetoran: (id: string, data: Partial<{
    tanggal: string;
    jenis: "ZIYADAH" | "MURAJAAH";
    surahMulaiId: number;
    ayatMulai: number;
    surahSelesaiId: number;
    ayatSelesai: number;
    nilaiTajwid: number;
    nilaiMakhraj: number;
    nilaiKelancaran: number;
    status: "LANCAR" | "PERLU_PERBAIKAN" | "ULANG";
    catatan?: string | null;
  }>) => request<ApiSetoranTahfidz>(`/tahfidz/setoran/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteTahfidzSetoran: (id: string) => request<null>(`/tahfidz/setoran/${id}`, { method: "DELETE" }),
  tahfidzProgresSiswa: (siswaId: string, semesterId?: string) =>
    request<ApiTahfidzProgress>(`/tahfidz/progres/${siswaId}${semesterId ? `?semesterId=${semesterId}` : ""}`),
  tahfidzProgresKelas: (kelasId: string) =>
    request<{ siswaId: string; nis: string; nama: string; totalAyat: number; terakhirSetor: string | null; rataRataNilai: number }[]>(
      `/tahfidz/progres/kelas/${kelasId}`
    ),
  tahfidzProgresHalaqah: (halaqahId: string) =>
    request<{
      halaqah: { id: string; nama: string; muhafiz?: { id: string; nama: string } };
      siswa: { siswaId: string; nis: string; nama: string; totalAyat: number; terakhirSetor: string | null; rataRataNilai: number }[];
    }>(`/tahfidz/progres/halaqah/${halaqahId}`),
  tahfidzHalaqah: (semesterId?: string) =>
    request<ApiHalaqah[]>(`/tahfidz/halaqah${semesterId ? `?semesterId=${semesterId}` : ""}`),
  createTahfidzHalaqah: (data: { nama: string; muhafizId: string; semesterId?: string }) =>
    request<ApiHalaqah>("/tahfidz/halaqah", { method: "POST", body: JSON.stringify(data) }),
  deleteTahfidzHalaqah: (id: string) => request<null>(`/tahfidz/halaqah/${id}`, { method: "DELETE" }),
  updateHalaqahAnggota: (halaqahId: string, siswaIds: string[]) =>
    request<{ halaqahId: string; totalAnggota: number }>(`/tahfidz/halaqah/${halaqahId}/anggota`, {
      method: "PUT",
      body: JSON.stringify({ siswaIds }),
    }),
  tahfidzTargets: (semesterId?: string) =>
    request<ApiTargetTahfidz[]>(`/tahfidz/target${semesterId ? `?semesterId=${semesterId}` : ""}`),
  createTahfidzTarget: (data: { semesterId?: string; kelasId?: string | null; siswaId?: string | null; targetAyat: number; keterangan?: string | null }) =>
    request<ApiTargetTahfidz>("/tahfidz/target", { method: "POST", body: JSON.stringify(data) }),
  deleteTahfidzTarget: (id: string) => request<null>(`/tahfidz/target/${id}`, { method: "DELETE" }),
  tahfidzWarnings: (hari?: number) =>
    request<{ siswa: { id: string; nis: string; nama: string; kelas?: { id: string; nama: string } | null }; terakhirSetor: string | null; hariTanpaSetoran: number | null; alasan: string }[]>(
      `/tahfidz/peringatan${hari ? `?hari=${hari}` : ""}`
    ),

  // Notifikasi
  notifications: () => request<{ items: ApiNotification[]; unreadCount: number }>("/notifikasi"),
  markNotificationRead: (id: string) => request<ApiNotification>(`/notifikasi/${id}/dibaca`, { method: "PATCH" }),
  markAllNotificationsRead: () => request<{ updatedCount: number }>("/notifikasi/baca-semua", { method: "PATCH" }),
  notificationPreferences: () => request<ApiNotificationPref[]>("/notifikasi/preferensi"),
  updateNotificationPreferences: (items: { jenis: string; aktif: boolean }[]) =>
    request<any>("/notifikasi/preferensi", { method: "PUT", body: JSON.stringify({ items }) }),
};
