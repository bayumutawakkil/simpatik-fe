import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { api } from "../../src/api";
import { MasterPage } from "../../src/views/master/MasterView";
import { StudentsPage } from "../../src/views/students/StudentsView";

vi.mock("../../src/api", () => ({
  api: {
    teachers: vi.fn(),
    classes: vi.fn(),
    subjects: vi.fn(),
    assignments: vi.fn(),
    createClass: vi.fn(),
    updateClass: vi.fn(),
    deleteClass: vi.fn(),
    updateStudent: vi.fn(),
    createStudent: vi.fn(),
    deleteStudent: vi.fn(),
  },
}));

const classRow = {
  id: "class-1",
  nama: "X IPA 1",
  tingkat: 10,
  tahunAjaran: "2026/2027",
  waliKelasId: "teacher-1",
  waliKelas: { id: "teacher-1", nama: "Guru Uji" },
  _count: { siswa: 2, penugasan: 1 },
};

const teacherRow = {
  id: "teacher-1",
  nip: "1980001",
  nama: "Guru Uji",
  user: { id: "user-1", name: "Guru Uji", email: "guru@example.test", role: "GURU" as const, isActive: true },
  penugasan: [],
};

describe("Master and student data actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.teachers).mockResolvedValue([teacherRow]);
    vi.mocked(api.classes).mockResolvedValue([classRow]);
    vi.mocked(api.subjects).mockResolvedValue([]);
    vi.mocked(api.assignments).mockResolvedValue([]);
    vi.mocked(api.createClass).mockResolvedValue(classRow);
  });

  it("opens row details and only offers a new class form, not a class selector", async () => {
    const user = userEvent.setup();
    render(<MasterPage type="classes" notify={vi.fn()} />);

    await screen.findByText("X IPA 1");
    await user.click(screen.getByRole("button", { name: "Lihat" }));
    expect(screen.getByRole("heading", { name: "Detail Data Kelas" })).toBeVisible();
    expect(screen.getByText("Jumlah siswa")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Tutup" }));

    await user.click(screen.getByRole("button", { name: "Tambah Kelas" }));
    expect(screen.getByLabelText("Nama kelas")).toBeVisible();
    expect(screen.getByLabelText("Tingkat")).toBeVisible();
    expect(screen.getByLabelText("Tahun ajaran")).toBeVisible();
    expect(screen.queryByLabelText(/kode|identitas|pilih kelas/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Wali kelas (opsional)")).toBeVisible();
    expect(screen.queryByRole("option", { name: "X IPA 1" })).not.toBeInTheDocument();
  });

  it("persists class fields using the class schema", async () => {
    const user = userEvent.setup();
    render(<MasterPage type="classes" notify={vi.fn()} />);
    await user.click(await screen.findByRole("button", { name: "Tambah Kelas" }));

    await user.type(screen.getByLabelText("Nama kelas"), "XI IPA 2");
    await user.type(screen.getByLabelText("Tingkat"), "11");
    await user.type(screen.getByLabelText("Tahun ajaran"), "2026/2027");
    await user.selectOptions(screen.getByLabelText("Wali kelas (opsional)"), "teacher-1");
    await user.click(screen.getByRole("button", { name: "Simpan" }));

    await waitFor(() => expect(api.createClass).toHaveBeenCalledWith({
      nama: "XI IPA 2",
      tingkat: 11,
      tahunAjaran: "2026/2027",
      waliKelasId: "teacher-1",
    }));
  });

  it("opens student detail instead of showing a success toast only", async () => {
    const student = {
      id: "student-1",
      nis: "2026001",
      name: "Siswa Uji",
      className: "X IPA 1",
      classId: "class-1",
      gender: "PEREMPUAN",
      birthDate: "2010-03-04",
      status: "Aktif",
      current: 0,
      previous: 0,
      attendance: 0,
      achievements: 0,
    };
    render(<StudentsPage role="admin" students={[student]} setStudents={vi.fn()} notify={vi.fn()} />);

    await userEvent.setup().click(await screen.findByRole("button", { name: "Lihat" }));
    expect(screen.getByRole("heading", { name: "Detail Siswa" })).toBeVisible();
    expect(screen.getByText("2010-03-04")).toBeVisible();
  });

  it("submits student identity, class and demographic fields to the student endpoint", async () => {
    const user = userEvent.setup();
    vi.mocked(api.createStudent).mockResolvedValue({
      id: "student-2",
      nis: "2026002",
      nama: "Siswa Baru",
      kelasId: "class-1",
      kelas: { id: "class-1", nama: "X IPA 1" },
      jenisKelamin: "LAKI_LAKI",
      tanggalLahir: "2010-05-06",
    });
    render(<StudentsPage role="admin" students={[]} setStudents={vi.fn()} notify={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: "Tambah Siswa" }));
    await user.type(screen.getByLabelText("Nama lengkap"), "Siswa Baru");
    await user.type(screen.getByLabelText("Nomor induk siswa (NIS)"), "2026002");
    await user.selectOptions(screen.getByLabelText("Jenis kelamin"), "LAKI_LAKI");
    fireEvent.change(screen.getByLabelText("Tanggal lahir"), { target: { value: "2010-05-06" } });
    await user.selectOptions(screen.getByLabelText("Penempatan kelas"), "class-1");
    await user.click(screen.getByRole("button", { name: "Simpan Data" }));

    await waitFor(() => expect(api.createStudent).toHaveBeenCalledWith(expect.objectContaining({
      nama: "Siswa Baru",
      nis: "2026002",
      jenisKelamin: "LAKI_LAKI",
      tanggalLahir: "2010-05-06",
      kelasId: "class-1",
    })));
  });
});
