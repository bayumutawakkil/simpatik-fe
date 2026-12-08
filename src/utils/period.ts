export type AcademicSemester = "Ganjil" | "Genap";

export type AcademicPeriod = {
  value: string;
  academicYear: string;
  semester: AcademicSemester;
  label: string;
  fullLabel: string;
  semesterId?: string;
  isAktif?: boolean;
};

export function mapSemesterToAcademicPeriod(sem: {
  id: string;
  nama: "GANJIL" | "GENAP";
  isAktif: boolean;
  tahunAjaran?: { nama: string };
}): AcademicPeriod {
  const academicYear = sem.tahunAjaran?.nama || "2026/2027";
  const semester: AcademicSemester = sem.nama === "GENAP" ? "Genap" : "Ganjil";
  return {
    value: sem.id,
    semesterId: sem.id,
    isAktif: sem.isAktif,
    academicYear,
    semester,
    label: `${academicYear} · ${semester}${sem.isAktif ? " (Aktif)" : ""}`,
    fullLabel: `Semester ${semester} ${academicYear}`,
  };
}

/**
 * Menghitung periode semester dan tahun ajaran aktif dari tanggal berjalan.
 * Juli–Desember = Ganjil (YYYY/(YYYY+1)), Januari–Juni = Genap ((YYYY-1)/YYYY).
 */
export function getCurrentAcademicPeriod(date = new Date()): AcademicPeriod {
  const year = date.getFullYear();
  const month = date.getMonth();
  const semester: AcademicSemester = month >= 6 ? "Ganjil" : "Genap";
  const academicYear = month >= 6 ? `${year}/${year + 1}` : `${year - 1}/${year}`;
  return {
    value: `${academicYear}-${semester}`,
    academicYear,
    semester,
    label: `${academicYear} · ${semester}`,
    fullLabel: `Semester ${semester} ${academicYear}`,
  };
}

/**
 * Mengembalikan daftar opsi periode tahun ajaran aktif (semester berjalan di urutan pertama).
 */
export function getAvailableAcademicPeriods(date = new Date()): AcademicPeriod[] {
  // TODO: Ambil daftar tahun ajaran dan semester dari endpoint backend jika sudah tersedia.
  const current = getCurrentAcademicPeriod(date);
  const otherSemester: AcademicSemester = current.semester === "Ganjil" ? "Genap" : "Ganjil";
  const otherPeriod: AcademicPeriod = {
    value: `${current.academicYear}-${otherSemester}`,
    academicYear: current.academicYear,
    semester: otherSemester,
    label: `${current.academicYear} · ${otherSemester}`,
    fullLabel: `Semester ${otherSemester} ${current.academicYear}`,
  };
  return [current, otherPeriod];
}

/** Memformat tanggal menjadi string panjang bahasa Indonesia (contoh: "Selasa, 8 Desember 2026"). */
export function formatTodayIndonesian(date = new Date()): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

/** Memformat tanggal lokal menjadi YYYY-MM-DD tanpa pergeseran UTC. */
export function formatIsoDate(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Memformat input YYYY-MM-DD menjadi tanggal lengkap bahasa Indonesia. */
export function formatIndonesianDateFromIso(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return formatTodayIndonesian();
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(year, month - 1, day);
  if (Number.isNaN(parsed.getTime())) return formatTodayIndonesian();
  return formatTodayIndonesian(parsed);
}
