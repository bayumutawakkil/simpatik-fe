import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, renderHook, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { canAccessPage } from "../../src/models/app";
import { useSession } from "../../src/controllers/sessionController";
import { ParentDashboardView } from "../../src/views/ortu/ParentPortalViews";
import { api } from "../../src/api";

vi.mock("../../src/api", () => ({
  api: {
    me: vi.fn(),
    logout: vi.fn(),
    ortuChildren: vi.fn(),
    ortuSummary: vi.fn(),
  },
}));

describe("Fase 2 — Portal Orang Tua FE", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("canAccessPage membatasi role ortu hanya ke halaman portal orang tua", () => {
    expect(canAccessPage("ortu", "dashboard-ortu")).toBe(true);
    expect(canAccessPage("ortu", "nilai-anak")).toBe(true);
    expect(canAccessPage("ortu", "tahfidz-anak")).toBe(true);
    expect(canAccessPage("ortu", "notifikasi")).toBe(true);
    expect(canAccessPage("ortu", "dashboard")).toBe(false);
    expect(canAccessPage("ortu", "students")).toBe(false);
    expect(canAccessPage("ortu", "teachers")).toBe(false);
  });

  it("useSession memetakan ORANG_TUA dari /auth/me menjadi role 'ortu'", async () => {
    localStorage.setItem("token", "jwt-ortu");
    vi.mocked(api.me).mockResolvedValueOnce({
      id: "u-ortu",
      name: "Ibu Aulia",
      email: "ibu@simpatik.local",
      role: "ORANG_TUA",
      mustChangePassword: false,
    });

    const { result } = renderHook(() => useSession());
    await waitFor(() => expect(result.current.isChecking).toBe(false));
    expect(result.current.role).toBe("ortu");
  });

  it("ParentDashboardView menampilkan dua anak dan memuat ringkasan anak kedua saat berpindah tab", async () => {
    const user = userEvent.setup();
    vi.mocked(api.ortuChildren).mockResolvedValue([
      {
        id: "anak-1",
        nis: "2024001",
        nama: "Aulia Rahma",
        hubungan: "IBU",
        isPrimary: true,
        kelas: { id: "k-1", nama: "VII-A", tingkat: 7, tahunAjaran: "2026/2027" },
        waliKelas: "Pak Bambang",
        status: "BAIK",
      },
      {
        id: "anak-2",
        nis: "2024002",
        nama: "Fikri Ramadhan",
        hubungan: "IBU",
        isPrimary: false,
        kelas: { id: "k-2", nama: "VIII-B", tingkat: 8, tahunAjaran: "2026/2027" },
        waliKelas: "Bu Siti",
        status: "PERHATIAN",
      },
    ]);
    vi.mocked(api.ortuSummary)
      .mockResolvedValueOnce({
        rataRataNilai: 90,
        persentaseKehadiran: 98,
        jumlahPrestasi: 2,
        tahfidz: null,
        raporTerbit: true,
        catatanTerbaru: [],
      })
      .mockResolvedValueOnce({
        rataRataNilai: 76,
        persentaseKehadiran: 85,
        jumlahPrestasi: 0,
        tahfidz: null,
        raporTerbit: false,
        catatanTerbaru: [],
      });

    render(
      <ParentDashboardView
        notify={vi.fn()}
        go={vi.fn()}
        logout={vi.fn()}
      />
    );

    await waitFor(() => expect(api.ortuSummary).toHaveBeenCalledWith("anak-1", undefined));
    expect(screen.getByText("90")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /Fikri Ramadhan/i }));
    await waitFor(() => expect(api.ortuSummary).toHaveBeenCalledWith("anak-2", undefined));
    expect(screen.getByText("76")).toBeInTheDocument();
  });
});
