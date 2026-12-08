import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { mapSemesterToAcademicPeriod } from "../../src/utils/period";
import { AcademicYearView } from "../../src/views/master/AcademicYearView";
import { api } from "../../src/api";

vi.mock("../../src/api", () => ({
  api: {
    academicYears: vi.fn(),
    semesters: vi.fn(),
    classes: vi.fn(),
    subjects: vi.fn(),
    gradeWeights: vi.fn(),
    activateSemester: vi.fn(),
    createAcademicYear: vi.fn(),
    promoteStudents: vi.fn(),
    saveGradeWeight: vi.fn(),
    students: vi.fn(),
  },
}));

describe("Fase 1 — Tahun Ajaran, Semester, & Bobot Nilai FE", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.academicYears).mockResolvedValue([
      {
        id: "ta-1",
        nama: "2026/2027",
        tanggalMulai: "2026-07-01",
        tanggalSelesai: "2027-06-30",
        semester: [
          { id: "sem-1", tahunAjaranId: "ta-1", nama: "GANJIL", isAktif: true },
          { id: "sem-2", tahunAjaranId: "ta-1", nama: "GENAP", isAktif: false },
        ],
      },
    ]);
    vi.mocked(api.semesters).mockResolvedValue([
      { id: "sem-1", tahunAjaranId: "ta-1", nama: "GANJIL", isAktif: true, tahunAjaran: { id: "ta-1", nama: "2026/2027", tanggalMulai: "2026-07-01", tanggalSelesai: "2027-06-30" } },
      { id: "sem-2", tahunAjaranId: "ta-1", nama: "GENAP", isAktif: false, tahunAjaran: { id: "ta-1", nama: "2026/2027", tanggalMulai: "2026-07-01", tanggalSelesai: "2027-06-30" } },
    ]);
    vi.mocked(api.classes).mockResolvedValue([{ id: "k-1", nama: "VII-A", tingkat: 7, tahunAjaran: "2026/2027" }]);
    vi.mocked(api.subjects).mockResolvedValue([{ id: "m-1", kode: "MTK", nama: "Matematika", kkm: 75 }]);
    vi.mocked(api.gradeWeights).mockResolvedValue({
      defaultGlobal: { harian: 20, tugas: 20, uts: 30, uas: 30 },
      items: [],
    });
    vi.mocked(api.students).mockResolvedValue([]);
  });

  it("mapSemesterToAcademicPeriod memetakan semester API ke AcademicPeriod", () => {
    const mapped = mapSemesterToAcademicPeriod({
      id: "sem-1",
      nama: "GANJIL",
      isAktif: true,
      tahunAjaran: { nama: "2026/2027" },
    });
    expect(mapped.semesterId).toBe("sem-1");
    expect(mapped.semester).toBe("Ganjil");
    expect(mapped.academicYear).toBe("2026/2027");
    expect(mapped.isAktif).toBe(true);
    expect(mapped.label).toContain("(Aktif)");
  });

  it("AcademicYearView menampilkan tahun ajaran dan memanggil activateSemester", async () => {
    const user = userEvent.setup();
    const notify = vi.fn();
    vi.mocked(api.activateSemester).mockResolvedValue({
      id: "sem-2",
      tahunAjaranId: "ta-1",
      nama: "GENAP",
      isAktif: true,
    });

    render(<AcademicYearView notify={notify} />);

    await waitFor(() => expect(screen.getByText("GENAP")).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Aktifkan" }));

    await waitFor(() => expect(api.activateSemester).toHaveBeenCalledWith("sem-2"));
    expect(notify).toHaveBeenCalledWith("Semester aktif berhasil diperbarui.");
  });

  it("AcademicYearView menonaktifkan tombol simpan bobot jika total tidak sama dengan 100", async () => {
    const user = userEvent.setup();
    render(<AcademicYearView notify={vi.fn()} />);

    await waitFor(() => expect(screen.getByRole("button", { name: "Bobot Nilai" })).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Bobot Nilai" }));

    const harianInput = screen.getByLabelText("Harian (%)");
    await user.clear(harianInput);
    await user.type(harianInput, "50");

    expect(screen.getByText(/Harus tepat 100%/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Simpan Bobot Nilai" })).toBeDisabled();
  });
});
