import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import {
  formatIndonesianDateFromIso,
  formatTodayIndonesian,
  getAvailableAcademicPeriods,
  getCurrentAcademicPeriod,
} from "../../src/utils/period";
import { getUserDisplayName, getUserFirstName, getUserInitials } from "../../src/utils/user";
import { Badge, STATUS_TONE } from "../../src/views/shared";
import { Login } from "../../src/views/auth/LoginView";
import { Dashboard } from "../../src/views/dashboard/DashboardView";
import { AppShell } from "../../src/views/layout/AppShell";
import { StudentsPage } from "../../src/views/students/StudentsView";
import { api } from "../../src/api";
import type { Achievement, Student } from "../../src/models/app";

const sampleStudents: Student[] = [
  {
    id: "s-1",
    nis: "2026001",
    name: "Aulia Rahma",
    className: "Kelas A",
    status: "Aktif",
    current: 88,
    previous: 84,
    attendance: 96,
    achievements: 1,
  },
  {
    id: "s-2",
    nis: "2026002",
    name: "Fikri Ramadhan",
    className: "Kelas A",
    status: "Aktif",
    current: 72,
    previous: 81,
    attendance: 75,
    achievements: 0,
  },
];

const sampleAchievements: Achievement[] = [
  {
    id: "a-1",
    student: "Aulia Rahma",
    name: "Juara 1 Tahfiz",
    field: "Keagamaan",
    level: "Kota",
    date: "12 Jan 2026",
    result: "Juara 1",
    status: "Menunggu Verifikasi",
  },
];

describe("Period and Date Utilities", () => {
  it("menghitung semester Ganjil pada bulan Juli-Desember dan Genap pada Januari-Juni", () => {
    const ganjil = getCurrentAcademicPeriod(new Date(2026, 7, 15)); // Agustus 2026
    expect(ganjil.semester).toBe("Ganjil");
    expect(ganjil.academicYear).toBe("2026/2027");
    expect(ganjil.label).toBe("2026/2027 · Ganjil");
    expect(ganjil.fullLabel).toBe("Semester Ganjil 2026/2027");

    const genap = getCurrentAcademicPeriod(new Date(2026, 1, 24)); // Februari 2026
    expect(genap.semester).toBe("Genap");
    expect(genap.academicYear).toBe("2025/2026");
    expect(genap.label).toBe("2025/2026 · Genap");
    expect(genap.fullLabel).toBe("Semester Genap 2025/2026");
  });

  it("mengembalikan opsi periode berjalan dan memformat tanggal Indonesia", () => {
    const periods = getAvailableAcademicPeriods(new Date(2026, 11, 8));
    expect(periods).toHaveLength(2);
    expect(periods[0].semester).toBe("Ganjil");
    expect(periods[1].semester).toBe("Genap");

    expect(formatTodayIndonesian(new Date(2026, 11, 8))).toContain("2026");
    expect(formatIndonesianDateFromIso("2026-12-08")).toContain("Desember 2026");
  });
});

describe("User Profile Utilities", () => {
  it("membuat inisial dua huruf, nama depan tanpa gelar, dan fallback peran", () => {
    expect(getUserInitials("Bambang Sudjatmiko")).toBe("BS");
    expect(getUserInitials("Admin")).toBe("AD");
    expect(getUserFirstName({ name: "Bambang Sudjatmiko" }, "guru")).toBe("Bambang");
    expect(getUserFirstName(null, "kepsek")).toBe("Kepala Sekolah");
    expect(getUserDisplayName({ name: "" }, "admin")).toBe("Administrator");
  });
});

describe("Badge Explicit Status Mapping", () => {
  it("memetakan status secara eksplisit dan fallback ke neutral untuk status tak dikenal", () => {
    expect(STATUS_TONE["Terverifikasi"]).toBe("success");
    expect(STATUS_TONE["Perlu Revisi"]).toBe("danger");
    expect(STATUS_TONE["Menunggu Verifikasi"]).toBe("warning");
    expect(STATUS_TONE["Stabil"]).toBe("neutral");

    const { rerender, container } = render(<Badge status="Menunggu Verifikasi" />);
    expect(container.querySelector(".badge")).toHaveClass("badge-warning");
    expect(screen.getByText("Menunggu Verifikasi")).toBeInTheDocument();

    rerender(<Badge status="Status Tidak Dikenal" />);
    expect(container.querySelector(".badge")).toHaveClass("badge-neutral");
    expect(screen.getByText("Status Tidak Dikenal")).toBeInTheDocument();
  });
});

describe("Login Accessibility & Help Text", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("menampilkan atribut aksesibilitas wajib, teks bantuan username, dan alert error", async () => {
    const user = userEvent.setup();
    render(<Login onLogin={vi.fn()} />);

    const usernameInput = screen.getByLabelText(/^Username/);
    const passwordInput = screen.getByLabelText("Password");

    expect(usernameInput).toBeRequired();
    expect(usernameInput).toHaveAttribute("aria-required", "true");
    expect(passwordInput).toBeRequired();
    expect(passwordInput).toHaveAttribute("aria-required", "true");
    expect(screen.getByText("Gunakan username atau email yang diberikan admin sekolah.")).toBeInTheDocument();
    expect(screen.getByText("Butuh bantuan? Hubungi administrator sekolah.")).toBeInTheDocument();

    const describedBy = usernameInput.getAttribute("aria-describedby") || "";
    expect(describedBy.length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Masuk ke SIMPATIK" }));
    const alerts = screen.getAllByRole("alert");
    expect(alerts.some((el) => el.textContent?.includes("Username dan password wajib diisi."))).toBe(true);
  });
});

describe("Dashboard Role Ordering", () => {
  it("menempatkan Aksi cepat di bawah welcome sebelum kartu statistik untuk Guru", () => {
    const { container } = render(
      <Dashboard
        role="guru"
        user={{ name: "Bambang Sudjatmiko", email: "bambang@simpatik.test", role: "GURU" }}
        students={sampleStudents}
        achievements={sampleAchievements}
        go={vi.fn()}
      />
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Selamat datang, Bambang");
    const pageEl = container.querySelector(".page")!;
    const children = Array.from(pageEl.children);
    const welcomeIndex = children.findIndex((el) => el.classList.contains("welcome"));
    const quickActionsIndex = children.findIndex((el) => el.classList.contains("quick-actions"));
    const statsIndex = children.findIndex((el) => el.classList.contains("stats-grid"));

    expect(quickActionsIndex).toBe(welcomeIndex + 1);
    expect(quickActionsIndex).toBeLessThan(statsIndex);
  });

  it("menempatkan Menunggu Verifikasi di atas grafik untuk Admin", () => {
    const { container } = render(
      <Dashboard
        role="admin"
        user={{ name: "Siti Aminah", email: "admin@simpatik.test", role: "ADMIN" }}
        students={sampleStudents}
        achievements={sampleAchievements}
        go={vi.fn()}
      />
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Selamat datang, Siti");
    const pageEl = container.querySelector(".page")!;
    const children = Array.from(pageEl.children);
    const priorityIndex = children.findIndex((el) => el.classList.contains("priority-card"));
    const chartGridIndex = children.findIndex((el) => el.classList.contains("dashboard-grid") && !el.classList.contains("lower"));

    expect(priorityIndex).toBeGreaterThan(-1);
    expect(priorityIndex).toBeLessThan(chartGridIndex);
  });

  it("mempertahankan grafik sebelum Prestasi Terverifikasi untuk Kepala Sekolah", () => {
    const { container } = render(
      <Dashboard
        role="kepsek"
        user={{ name: "Hendra Wijaya", email: "kepsek@simpatik.test", role: "KEPSEK" }}
        students={sampleStudents}
        achievements={sampleAchievements}
        go={vi.fn()}
      />
    );

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Selamat datang, Hendra");
    const pageEl = container.querySelector(".page")!;
    const children = Array.from(pageEl.children);
    const chartGridIndex = children.findIndex((el) => el.classList.contains("dashboard-grid") && !el.classList.contains("lower"));
    const lowerGridIndex = children.findIndex((el) => el.classList.contains("lower"));

    expect(chartGridIndex).toBeGreaterThan(-1);
    expect(lowerGridIndex).toBeGreaterThan(chartGridIndex);
  });
});

describe("AppShell Notifications, User Menu, and Menu Consistency", () => {
  it("menampilkan dropdown notifikasi kosong tanpa titik merah, profil dari login, dan label Nilai Akademik", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/grades"]}>
        <AppShell
          role="guru"
          user={{ name: "Bambang Sudjatmiko", email: "bambang@simpatik.test", role: "GURU" }}
          page="grades"
        >
          <div>Konten</div>
        </AppShell>
      </MemoryRouter>
    );

    // Profil pengguna dan aria-label akun
    expect(screen.getByRole("button", { name: "Buka pengaturan akun" })).toBeInTheDocument();
    expect(screen.getAllByText("Bambang Sudjatmiko").length).toBeGreaterThan(0);
    expect(screen.getByText("BS")).toBeInTheDocument();

    // Label menu dan breadcrumb konsisten
    expect(screen.getByRole("link", { name: "Nilai Akademik" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Penilaian" })).not.toBeInTheDocument();

    // Tombol notifikasi tidak memiliki titik merah saat kosong & membuka dropdown
    const notifBtn = screen.getByRole("button", { name: "Notifikasi" });
    expect(notifBtn.querySelector("i")).toBeNull();
    await user.click(notifBtn);
    expect(screen.getByText("Belum ada notifikasi")).toBeInTheDocument();
  });
});

describe("StudentsPage 20-Row Pagination", () => {
  it("menampilkan maksimal 20 siswa per halaman dan berpindah ke halaman 2 saat data > 20", async () => {
    const user = userEvent.setup();
    const spy = vi.spyOn(api, "classes").mockResolvedValue([]);
    const manyStudents: Student[] = Array.from({ length: 25 }, (_, i) => ({
      id: `st-${i + 1}`,
      nis: `2026${String(i + 1).padStart(3, "0")}`,
      name: `Siswa Uji ${i + 1}`,
      className: "VII-A",
      status: "Aktif",
      current: 85,
      previous: 80,
      attendance: 95,
      achievements: 0,
    }));

    const { rerender } = render(
      <StudentsPage role="admin" students={manyStudents} setStudents={vi.fn()} notify={vi.fn()} />
    );

    expect(screen.getByText("Menampilkan 1–20 dari 25 siswa")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(21); // 1 header + 20 data
    expect(screen.getByRole("navigation", { name: "Paginasi data" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "2" }));
    expect(screen.getByText("Menampilkan 21–25 dari 25 siswa")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(6); // 1 header + 5 sisa data
    expect(screen.getByText("Siswa Uji 25")).toBeInTheDocument();

    // Jika <= 20 data, kontrol navigasi halaman tidak muncul
    rerender(
      <StudentsPage role="admin" students={manyStudents.slice(0, 20)} setStudents={vi.fn()} notify={vi.fn()} />
    );
    expect(screen.getByText("Menampilkan 1–20 dari 20 siswa")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Paginasi data" })).not.toBeInTheDocument();
    spy.mockRestore();
  });
});
