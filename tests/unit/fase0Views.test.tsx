import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GradesPage, AttendancePage } from "../../src/views/academic/AcademicViews";
import { MonitoringPage } from "../../src/views/monitoring/MonitoringView";
import { Dashboard } from "../../src/views/dashboard/DashboardView";
import { ReportsPage } from "../../src/views/reports/ReportsView";
import { api } from "../../src/api";
import type { Student } from "../../src/models/app";

vi.mock("../../src/api", () => ({
  api: {
    classes: vi.fn(),
    subjects: vi.fn(),
    grades: vi.fn(),
    saveGradeBatch: vi.fn(),
    updateGrade: vi.fn(),
    attendance: vi.fn(),
    saveAttendanceBatch: vi.fn(),
    updateAttendance: vi.fn(),
    monitoringIndicators: vi.fn(),
    monitoringDrops: vi.fn(),
    monitoringStudent: vi.fn(),
    adminDashboard: vi.fn(),
    teacherDashboard: vi.fn(),
    dashboardStats: vi.fn(),
    reportMatrix: vi.fn(),
    reportStudents: vi.fn(),
    reportGrades: vi.fn(),
    reportAttendance: vi.fn(),
    reportAchievements: vi.fn(),
    downloadReportPdf: vi.fn(),
  },
}));

const sampleStudents: Student[] = [
  {
    id: "s-1",
    nis: "2026001",
    name: "Aulia Rahma",
    className: "VII-A",
    classId: "k-1",
    status: "Aktif",
    current: 0,
    previous: 0,
    attendance: 0,
    achievements: 0,
  },
];

describe("Fase 0.3 — Integrasi API Halaman FE", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.classes).mockResolvedValue([
      { id: "k-1", nama: "VII-A", tingkat: 7, tahunAjaran: "2026/2027" },
    ]);
    vi.mocked(api.subjects).mockResolvedValue([
      { id: "m-1", kode: "MTK", nama: "Matematika", kkm: 75 },
    ]);
    vi.mocked(api.grades).mockResolvedValue([
      {
        id: "g-1",
        siswaId: "s-1",
        mataPelajaranId: "m-1",
        guruId: "guru-1",
        periode: "Semester Ganjil 2026/2027",
        jenis: "HARIAN",
        pertemuan: 1,
        nilai: 88,
      },
    ]);
    vi.mocked(api.attendance).mockResolvedValue([]);
    vi.mocked(api.monitoringIndicators).mockResolvedValue([
      { siswaId: "s-1", nama: "Aulia Rahma", rataRata: 88, kehadiran: 95, status: "BAIK" },
    ]);
    vi.mocked(api.monitoringDrops).mockResolvedValue([]);
    vi.mocked(api.adminDashboard).mockResolvedValue({
      siswa: 42,
      guru: 12,
      kelas: 6,
      prestasi: 9,
      prestasiPending: 2,
    });
    vi.mocked(api.dashboardStats).mockResolvedValue({
      labels: ["Aulia Rahma"],
      nilai: [88],
    });
    vi.mocked(api.reportMatrix).mockResolvedValue([
      {
        id: "s-1",
        nama: "Aulia Rahma",
        nis: "2026001",
        kelas: "VII-A",
        kelasId: "k-1",
        nilaiMapel: { MTK: 88 },
        rataRata: 88,
        statusKetuntasan: "Tuntas",
      },
    ]);
  });

  it("GradesPage memuat kelas, mapel, dan nilai dari API tanpa hardcode Kelas A", async () => {
    render(<GradesPage students={sampleStudents} setStudents={vi.fn()} notify={vi.fn()} />);

    await waitFor(() => {
      expect(api.classes).toHaveBeenCalled();
      expect(api.subjects).toHaveBeenCalled();
      expect(api.grades).toHaveBeenCalled();
    });
    expect(screen.getByDisplayValue("88")).toBeInTheDocument();
  });

  it("AttendancePage memuat data kehadiran dan menyimpan via saveAttendanceBatch", async () => {
    const user = userEvent.setup();
    vi.mocked(api.saveAttendanceBatch).mockResolvedValue([]);
    render(<AttendancePage students={sampleStudents} setStudents={vi.fn()} notify={vi.fn()} />);

    await waitFor(() => expect(api.attendance).toHaveBeenCalled());
    await user.click(screen.getByRole("button", { name: "Tandai Semua Hadir" }));
    await user.click(screen.getByRole("button", { name: "Simpan Kehadiran" }));

    await waitFor(() => expect(api.saveAttendanceBatch).toHaveBeenCalled());
  });

  it("MonitoringPage mengambil indikator dari API", async () => {
    render(<MonitoringPage students={sampleStudents} />);
    await waitFor(() => expect(api.monitoringIndicators).toHaveBeenCalled());
    expect(screen.getByText("Aulia Rahma")).toBeInTheDocument();
    expect(screen.getByText("95%")).toBeInTheDocument();
  });

  it("Dashboard mengambil ringkasan admin dan statistik grafik dari API", async () => {
    render(
      <Dashboard
        role="admin"
        user={{ name: "Admin", email: "admin@test.com", role: "ADMIN" }}
        students={sampleStudents}
        achievements={[]}
        go={vi.fn()}
      />
    );

    await waitFor(() => {
      expect(api.adminDashboard).toHaveBeenCalled();
      expect(api.dashboardStats).toHaveBeenCalled();
    });
    expect(screen.getByText("42")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
  });

  it("ReportsPage menampilkan error nyata saat API gagal (bukan data palsu)", async () => {
    const user = userEvent.setup();
    const notify = vi.fn();
    vi.mocked(api.reportMatrix).mockRejectedValueOnce(new Error("Server laporan offline"));

    render(
      <ReportsPage
        role="admin"
        students={sampleStudents}
        achievements={[]}
        notify={notify}
      />
    );

    await user.click(screen.getByRole("button", { name: "Tampilkan Laporan" }));

    await waitFor(() => {
      expect(notify).toHaveBeenCalledWith("Server laporan offline", "error");
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Server laporan offline");
  });
});
