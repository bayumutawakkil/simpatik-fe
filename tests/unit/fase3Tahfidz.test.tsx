import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TahfidzView } from "../../src/views/tahfidz/TahfidzView";
import { ParentTahfidzView } from "../../src/views/ortu/ParentPortalViews";
import { api } from "../../src/api";
import type { Student } from "../../src/models/app";

vi.mock("../../src/api", () => ({
  api: {
    tahfidzSurah: vi.fn(),
    tahfidzHalaqah: vi.fn(),
    tahfidzSetoran: vi.fn(),
    tahfidzWarnings: vi.fn(),
    classes: vi.fn(),
    tahfidzTargets: vi.fn(),
    teachers: vi.fn(),
    tahfidzProgresKelas: vi.fn(),
    tahfidzProgresSiswa: vi.fn(),
    createTahfidzSetoran: vi.fn(),
    deleteTahfidzSetoran: vi.fn(),
    ortuChildren: vi.fn(),
    ortuTahfidz: vi.fn(),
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
    current: 85,
    previous: 82,
    attendance: 98,
    achievements: 1,
  },
];

describe("Fase 3 — UI Tahfidz & Orang Tua FE", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.tahfidzSurah).mockResolvedValue([
      { id: 1, nama: "Al-Fatihah", jumlahAyat: 7, juzMulai: 1 },
      { id: 78, nama: "An-Naba", jumlahAyat: 40, juzMulai: 30 },
    ]);
    vi.mocked(api.tahfidzHalaqah).mockResolvedValue([]);
    vi.mocked(api.tahfidzSetoran).mockResolvedValue([]);
    vi.mocked(api.tahfidzWarnings).mockResolvedValue([]);
    vi.mocked(api.classes).mockResolvedValue([{ id: "k-1", nama: "VII-A" }]);
    vi.mocked(api.tahfidzTargets).mockResolvedValue([]);
    vi.mocked(api.teachers).mockResolvedValue([]);
    vi.mocked(api.tahfidzProgresKelas).mockResolvedValue([]);
    vi.mocked(api.tahfidzProgresSiswa).mockResolvedValue({
      totalAyat: 7,
      totalAyatQuran: 6236,
      persentaseTotal: 0.11,
      surahTuntas: 1,
      juzTuntas: 0,
      terakhirSetor: "2026-12-08T00:00:00.000Z",
      streakHari: 2,
      perJuz: Array.from({ length: 30 }, (_, idx) => ({
        juz: idx + 1,
        totalAyat: idx === 0 ? 148 : 200,
        ayatHafal: idx === 0 ? 7 : 0,
        persentase: idx === 0 ? 4.73 : 0,
        status: idx === 0 ? "SEBAGIAN" : "BELUM",
      })),
      riwayatTerakhir: [],
    });
  });

  it("TahfidzView memuat surah referensi dan mengirim form setoran dengan benar", async () => {
    const user = userEvent.setup();
    const notify = vi.fn();
    vi.mocked(api.createTahfidzSetoran).mockResolvedValue({} as any);

    render(<TahfidzView role="guru" students={sampleStudents} notify={notify} />);

    await waitFor(() => expect(screen.getByLabelText("Surah Mulai")).toBeInTheDocument());

    await user.click(screen.getByRole("button", { name: /Simpan Setoran/i }));

    await waitFor(() => expect(api.createTahfidzSetoran).toHaveBeenCalledTimes(1));
    expect(api.createTahfidzSetoran).toHaveBeenCalledWith(
      expect.objectContaining({
        siswaId: "s-1",
        jenis: "ZIYADAH",
        surahMulaiId: 78,
        status: "LANCAR",
      })
    );
    expect(notify).toHaveBeenCalledWith("Setoran tahfidz berhasil dicatat.", "success");
  });

  it("ParentTahfidzView merender peta 30 juz dan riwayat setoran anak tanpa peringkat", async () => {
    const notify = vi.fn();
    vi.mocked(api.ortuChildren).mockResolvedValue([
      {
        id: "s-1",
        nis: "2026001",
        nama: "Aulia Rahma",
        hubungan: "IBU",
        isPrimary: true,
        kelas: { id: "k-1", nama: "VII-A", tingkat: 7, tahunAjaran: "2026/2027" },
        status: "BAIK",
      },
    ]);
    vi.mocked(api.ortuTahfidz).mockResolvedValue({
      totalAyat: 40,
      totalAyatQuran: 6236,
      persentaseTotal: 0.64,
      surahTuntas: 1,
      juzTuntas: 0,
      terakhirSetor: "2026-12-08T00:00:00.000Z",
      streakHari: 3,
      perJuz: Array.from({ length: 30 }, (_, idx) => ({
        juz: idx + 1,
        totalAyat: idx === 29 ? 564 : 200,
        ayatHafal: idx === 29 ? 40 : 0,
        persentase: idx === 29 ? 7.09 : 0,
        status: idx === 29 ? "SEBAGIAN" : "BELUM",
      })),
      target: { targetAyat: 100, persentaseTarget: 40 },
      riwayatTerakhir: [
        {
          id: "set-1",
          siswaId: "s-1",
          guruId: "g-1",
          semesterId: "sem-1",
          tanggal: "2026-12-08",
          jenis: "ZIYADAH",
          surahMulaiId: 78,
          ayatMulai: 1,
          surahSelesaiId: 78,
          ayatSelesai: 40,
          jumlahAyat: 40,
          nilaiTajwid: 90,
          nilaiMakhraj: 88,
          nilaiKelancaran: 92,
          nilaiAkhir: 90.2,
          status: "LANCAR",
          surahMulai: { id: 78, nama: "An-Naba" },
          surahSelesai: { id: 78, nama: "An-Naba" },
        },
      ],
    });

    render(<ParentTahfidzView notify={notify} />);

    await waitFor(() => expect(screen.getByLabelText("Peta hafalan 30 Juz")).toBeInTheDocument());
    expect(screen.getByText("Juz 30")).toBeInTheDocument();
    expect(screen.getByText(/An-Naba : 1/)).toBeInTheDocument();
    expect(screen.getByText(/Target Semester: 40 \/ 100 ayat/i)).toBeInTheDocument();
    expect(screen.queryByText(/peringkat|ranking/i)).not.toBeInTheDocument();
  });
});
