import { useEffect, useMemo, useState } from "react";
import {
  api,
  type ApiHalaqah,
  type ApiSetoranTahfidz,
  type ApiSurah,
  type ApiTahfidzJuzProgress,
  type ApiTahfidzProgress,
  type ApiTargetTahfidz,
} from "../../api";
import type { Role, Student } from "../../models/app";
import type { AcademicPeriod } from "../../utils/period";
import { StatCard } from "../dashboard/DashboardView";
import { Badge, Button, CardSkeleton, DEFAULT_PAGE_SIZE, Empty, Field, PageShell, Pagination } from "../shared";

const STATUS_LABEL: Record<ApiSetoranTahfidz["status"], string> = {
  LANCAR: "Lancar",
  PERLU_PERBAIKAN: "Perlu Perbaikan",
  ULANG: "Ulang",
};

export function Peta30Juz({ perJuz }: { perJuz: ApiTahfidzJuzProgress[] }) {
  if (!perJuz.length) {
    return <Empty title="Belum ada data 30 juz" desc="Data progres 30 juz akan muncul setelah surah referensi termuat." />;
  }
  return (
    <div className="juz-map-wrap">
      <div className="juz-legend">
        <span className="juz-legend-item"><i className="juz-dot tuntas" /> Tuntas (100%)</span>
        <span className="juz-legend-item"><i className="juz-dot sebagian" /> Sebagian</span>
        <span className="juz-legend-item"><i className="juz-dot belum" /> Belum dimulai</span>
      </div>
      <div className="juz-grid" role="list" aria-label="Peta hafalan 30 Juz">
        {perJuz.map((j) => {
          const tone = j.status === "TUNTAS" ? "tuntas" : j.status === "SEBAGIAN" ? "sebagian" : "belum";
          return (
            <div
              key={j.juz}
              role="listitem"
              className={`juz-cell ${tone}`}
              title={`Juz ${j.juz}: ${j.ayatHafal}/${j.totalAyat} ayat (${j.persentase}%)`}
            >
              <span className="juz-num">Juz {j.juz}</span>
              <strong>{j.persentase}%</strong>
              <small>{j.ayatHafal}/{j.totalAyat}</small>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SurahAyatPicker({
  surahList,
  surahMulaiId,
  ayatMulai,
  surahSelesaiId,
  ayatSelesai,
  onChange,
}: {
  surahList: ApiSurah[];
  surahMulaiId: number;
  ayatMulai: number;
  surahSelesaiId: number;
  ayatSelesai: number;
  onChange: (next: { surahMulaiId: number; ayatMulai: number; surahSelesaiId: number; ayatSelesai: number }) => void;
}) {
  const [crossSurah, setCrossSurah] = useState(surahMulaiId !== surahSelesaiId);
  const mulaiSurah = surahList.find((s) => s.id === surahMulaiId);
  const selesaiSurah = surahList.find((s) => s.id === surahSelesaiId);
  const maxMulai = mulaiSurah?.jumlahAyat ?? 286;
  const maxSelesai = selesaiSurah?.jumlahAyat ?? 286;
  const sameSurah = !crossSurah && surahMulaiId === surahSelesaiId;
  const ayatCount = sameSurah ? Math.max(1, ayatSelesai - ayatMulai + 1) : null;

  const setQuickCount = (count: number) => {
    setCrossSurah(false);
    const targetEnd = Math.min(maxMulai, ayatMulai + count - 1);
    onChange({
      surahMulaiId,
      ayatMulai,
      surahSelesaiId: surahMulaiId,
      ayatSelesai: targetEnd,
    });
  };

  return (
    <div className="stack-form">
      <div className={crossSurah ? "four-filters" : "tahfidz-ayat-grid"}>
        <Field label={crossSurah ? "Surah Mulai" : "Surah"}>
          <select
            aria-label="Surah Mulai"
            value={surahMulaiId}
            onChange={(e) => {
              const nextId = Number(e.target.value);
              const s = surahList.find((item) => item.id === nextId);
              const maxAyat = s?.jumlahAyat ?? 1;
              const nextAyatMulai = Math.min(Math.max(1, ayatMulai), maxAyat);
              const nextSelesaiId = crossSurah
                ? nextId > surahSelesaiId
                  ? nextId
                  : surahSelesaiId
                : nextId;
              const s2 = surahList.find((item) => item.id === nextSelesaiId);
              const nextAyatSelesai =
                nextSelesaiId === nextId
                  ? Math.max(nextAyatMulai, Math.min(ayatSelesai, maxAyat))
                  : Math.min(ayatSelesai, s2?.jumlahAyat ?? 1);
              onChange({
                surahMulaiId: nextId,
                ayatMulai: nextAyatMulai,
                surahSelesaiId: nextSelesaiId,
                ayatSelesai: nextAyatSelesai,
              });
            }}
          >
            {surahList.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id}. {s.nama} ({s.jumlahAyat} ayat)
              </option>
            ))}
          </select>
        </Field>
        <Field label="Ayat Mulai" hint={`1–${maxMulai}`}>
          <input
            type="number"
            aria-label="Ayat Mulai"
            min={1}
            max={maxMulai}
            value={ayatMulai}
            onChange={(e) => {
              const val = Math.min(maxMulai, Math.max(1, Number(e.target.value) || 1));
              onChange({
                surahMulaiId,
                ayatMulai: val,
                surahSelesaiId,
                ayatSelesai: surahMulaiId === surahSelesaiId && ayatSelesai < val ? val : ayatSelesai,
              });
            }}
          />
        </Field>
        {crossSurah && (
          <Field label="Surah Selesai">
            <select
              aria-label="Surah Selesai"
              value={surahSelesaiId}
              onChange={(e) => {
                const nextId = Number(e.target.value);
                const s2 = surahList.find((item) => item.id === nextId);
                const max2 = s2?.jumlahAyat ?? 1;
                onChange({
                  surahMulaiId,
                  ayatMulai,
                  surahSelesaiId: nextId,
                  ayatSelesai: Math.min(Math.max(1, ayatSelesai), max2),
                });
              }}
            >
              {surahList
                .filter((s) => s.id >= surahMulaiId)
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id}. {s.nama} ({s.jumlahAyat} ayat)
                  </option>
                ))}
            </select>
          </Field>
        )}
        <Field label={crossSurah ? "Ayat Selesai" : "Sampai Ayat"} hint={`Maks ${maxSelesai}`}>
          <input
            type="number"
            aria-label="Ayat Selesai"
            min={surahMulaiId === surahSelesaiId ? ayatMulai : 1}
            max={maxSelesai}
            value={ayatSelesai}
            onChange={(e) => {
              const minVal = surahMulaiId === surahSelesaiId ? ayatMulai : 1;
              const val = Math.min(maxSelesai, Math.max(minVal, Number(e.target.value) || minVal));
              onChange({ surahMulaiId, ayatMulai, surahSelesaiId, ayatSelesai: val });
            }}
          />
        </Field>
      </div>
      <div className="tahfidz-ayat-helpers">
        <div className="preset-chips">
          {ayatCount !== null && <span className="ayat-count-pill">{ayatCount} ayat dipilih</span>}
          <button type="button" className="preset-btn" onClick={() => setQuickCount(5)}>
            5 Ayat
          </button>
          <button type="button" className="preset-btn" onClick={() => setQuickCount(10)}>
            10 Ayat
          </button>
          <button
            type="button"
            className="preset-btn"
            onClick={() => {
              setCrossSurah(false);
              onChange({
                surahMulaiId,
                ayatMulai: 1,
                surahSelesaiId: surahMulaiId,
                ayatSelesai: maxMulai,
              });
            }}
          >
            1 Surah Penuh
          </button>
        </div>
        <label className="cross-surah-toggle">
          <input
            type="checkbox"
            checked={crossSurah}
            onChange={(e) => {
              const enabled = e.target.checked;
              setCrossSurah(enabled);
              if (!enabled) {
                onChange({
                  surahMulaiId,
                  ayatMulai,
                  surahSelesaiId: surahMulaiId,
                  ayatSelesai: Math.max(ayatMulai, Math.min(ayatSelesai, maxMulai)),
                });
              }
            }}
          />
          <span>Lintas surah</span>
        </label>
      </div>
    </div>
  );
}

type TabKey = "input" | "progres" | "riwayat" | "halaqah" | "target";

export function TahfidzView({
  role,
  students,
  notify,
  period,
}: {
  role: Role;
  students: Student[];
  notify: (m: string, type?: "success" | "error") => void;
  period?: AcademicPeriod;
}) {
  const isReadOnly = role === "kepsek";
  const isAdmin = role === "admin";
  const [tab, setTab] = useState<TabKey>(isReadOnly ? "progres" : "input");

  const [surahList, setSurahList] = useState<ApiSurah[]>([]);
  const [halaqahList, setHalaqahList] = useState<ApiHalaqah[]>([]);
  const [classesList, setClassesList] = useState<{ id: string; nama: string }[]>([]);
  const [teachersList, setTeachersList] = useState<{ id: string; nama: string }[]>([]);
  const [setoranList, setSetoranList] = useState<ApiSetoranTahfidz[]>([]);
  const [targets, setTargets] = useState<ApiTargetTahfidz[]>([]);
  const [warnings, setWarnings] = useState<
    { siswa: { id: string; nis: string; nama: string; kelas?: { id: string; nama: string } | null }; terakhirSetor: string | null; hariTanpaSetoran: number | null; alasan: string }[]
  >([]);
  const [loading, setLoading] = useState(true);

  // Form input setoran
  const [siswaId, setSiswaId] = useState("");
  const [halaqahId, setHalaqahId] = useState("");
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().slice(0, 10));
  const [jenis, setJenis] = useState<"ZIYADAH" | "MURAJAAH">("ZIYADAH");
  const [range, setRange] = useState({ surahMulaiId: 78, ayatMulai: 1, surahSelesaiId: 78, ayatSelesai: 10 });
  const [nilaiTajwid, setNilaiTajwid] = useState(85);
  const [nilaiMakhraj, setNilaiMakhraj] = useState(85);
  const [nilaiKelancaran, setNilaiKelancaran] = useState(88);
  const [statusSetoran, setStatusSetoran] = useState<"LANCAR" | "PERLU_PERBAIKAN" | "ULANG">("LANCAR");
  const [catatan, setCatatan] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Progres viewer state
  const [selectedProgresSiswaId, setSelectedProgresSiswaId] = useState("");
  const [selectedKelasId, setSelectedKelasId] = useState("");
  const [kelasSummary, setKelasSummary] = useState<
    { siswaId: string; nis: string; nama: string; totalAyat: number; terakhirSetor: string | null; rataRataNilai: number }[]
  >([]);
  const [siswaProgress, setSiswaProgress] = useState<ApiTahfidzProgress | null>(null);
  const [loadingProgress, setLoadingProgress] = useState(false);

  // Riwayat filter & paginasi
  const [filterSiswaId, setFilterSiswaId] = useState("");
  const [filterJenis, setFilterJenis] = useState("");
  const [progresPage, setProgresPage] = useState(1);
  const [riwayatPage, setRiwayatPage] = useState(1);

  // Admin Halaqah & Target form state
  const [newHalaqahNama, setNewHalaqahNama] = useState("");
  const [newHalaqahMuhafizId, setNewHalaqahMuhafizId] = useState("");
  const [editingHalaqah, setEditingHalaqah] = useState<ApiHalaqah | null>(null);
  const [editingAnggotaIds, setEditingAnggotaIds] = useState<string[]>([]);

  const [targetType, setTargetType] = useState<"KELAS" | "SISWA">("KELAS");
  const [targetKelasId, setTargetKelasId] = useState("");
  const [targetSiswaId, setTargetSiswaId] = useState("");
  const [targetAyat, setTargetAyat] = useState(100);
  const [targetKeterangan, setTargetKeterangan] = useState("");

  const loadBase = async () => {
    setLoading(true);
    try {
      const [surahs, halaqahs, setorans, warns, clsList, targetList, guruList] = await Promise.all([
        api.tahfidzSurah(),
        api.tahfidzHalaqah(period?.semesterId),
        api.tahfidzSetoran({ semesterId: period?.semesterId }),
        api.tahfidzWarnings().catch(() => []),
        api.classes().catch(() => []),
        api.tahfidzTargets(period?.semesterId).catch(() => []),
        isAdmin ? api.teachers().catch(() => []) : Promise.resolve([]),
      ]);
      setSurahList(surahs);
      setHalaqahList(halaqahs);
      setSetoranList(setorans);
      setWarnings(warns);
      setClassesList(clsList);
      setTargets(targetList);
      setTeachersList(guruList);
      if (surahs.length && !surahs.some((s) => s.id === range.surahMulaiId)) {
        const first = surahs[0];
        setRange({ surahMulaiId: first.id, ayatMulai: 1, surahSelesaiId: first.id, ayatSelesai: Math.min(5, first.jumlahAyat) });
      }
      if (!selectedKelasId && clsList.length) {
        setSelectedKelasId(clsList[0].id);
      }
      if (!targetKelasId && clsList.length) {
        setTargetKelasId(clsList[0].id);
      }
      if (!newHalaqahMuhafizId && guruList.length) {
        setNewHalaqahMuhafizId(guruList[0].id);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal memuat data tahfidz.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBase();
  }, [period?.semesterId, isAdmin]);

  useEffect(() => {
    if (students.length) {
      if (!siswaId) setSiswaId(students[0].id);
      if (!selectedProgresSiswaId) setSelectedProgresSiswaId(students[0].id);
      if (!targetSiswaId) setTargetSiswaId(students[0].id);
    }
  }, [students]);

  useEffect(() => {
    if (!selectedKelasId) return;
    api
      .tahfidzProgresKelas(selectedKelasId)
      .then(setKelasSummary)
      .catch(() => setKelasSummary([]));
  }, [selectedKelasId]);

  useEffect(() => {
    if (!selectedProgresSiswaId) {
      setSiswaProgress(null);
      return;
    }
    setLoadingProgress(true);
    api
      .tahfidzProgresSiswa(selectedProgresSiswaId, period?.semesterId)
      .then(setSiswaProgress)
      .catch((err) => notify(err instanceof Error ? err.message : "Gagal memuat progres siswa.", "error"))
      .finally(() => setLoadingProgress(false));
  }, [selectedProgresSiswaId, period?.semesterId]);

  useEffect(() => {
    setProgresPage(1);
  }, [selectedKelasId]);

  useEffect(() => {
    setRiwayatPage(1);
  }, [filterSiswaId, filterJenis]);

  const filteredSetoran = useMemo(() => {
    return setoranList.filter((item) => {
      if (filterSiswaId && item.siswaId !== filterSiswaId) return false;
      if (filterJenis && item.jenis !== filterJenis) return false;
      return true;
    });
  }, [setoranList, filterSiswaId, filterJenis]);

  const safeProgresPage = Math.min(progresPage, Math.max(1, Math.ceil(kelasSummary.length / DEFAULT_PAGE_SIZE)));
  const paginatedKelasSummary = kelasSummary.slice((safeProgresPage - 1) * DEFAULT_PAGE_SIZE, safeProgresPage * DEFAULT_PAGE_SIZE);

  const safeRiwayatPage = Math.min(riwayatPage, Math.max(1, Math.ceil(filteredSetoran.length / DEFAULT_PAGE_SIZE)));
  const paginatedSetoran = filteredSetoran.slice((safeRiwayatPage - 1) * DEFAULT_PAGE_SIZE, safeRiwayatPage * DEFAULT_PAGE_SIZE);

  const previewNilaiAkhir = Math.round((nilaiTajwid * 0.3 + nilaiMakhraj * 0.3 + nilaiKelancaran * 0.4) * 10) / 10;

  const applyScorePreset = (score: number, status: "LANCAR" | "PERLU_PERBAIKAN" | "ULANG") => {
    setNilaiTajwid(score);
    setNilaiMakhraj(score);
    setNilaiKelancaran(score);
    setStatusSetoran(status);
  };

  const handleSubmitSetoran = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!siswaId) {
      notify("Pilih siswa terlebih dahulu.", "error");
      return;
    }
    setSubmitting(true);
    try {
      await api.createTahfidzSetoran({
        siswaId,
        semesterId: period?.semesterId,
        halaqahId: halaqahId || null,
        tanggal,
        jenis,
        surahMulaiId: range.surahMulaiId,
        ayatMulai: range.ayatMulai,
        surahSelesaiId: range.surahSelesaiId,
        ayatSelesai: range.ayatSelesai,
        nilaiTajwid,
        nilaiMakhraj,
        nilaiKelancaran,
        status: statusSetoran,
        catatan: catatan.trim() || null,
      });
      notify("Setoran tahfidz berhasil dicatat.", "success");
      setCatatan("");
      const [setorans, warns] = await Promise.all([
        api.tahfidzSetoran({ semesterId: period?.semesterId }),
        api.tahfidzWarnings().catch(() => []),
      ]);
      setSetoranList(setorans);
      setWarnings(warns);
      if (selectedProgresSiswaId === siswaId) {
        api.tahfidzProgresSiswa(siswaId, period?.semesterId).then(setSiswaProgress).catch(() => {});
      }
      if (selectedKelasId) {
        api.tahfidzProgresKelas(selectedKelasId).then(setKelasSummary).catch(() => {});
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menyimpan setoran.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSetoran = async (id: string) => {
    try {
      await api.deleteTahfidzSetoran(id);
      notify("Setoran dihapus dan progres diperbarui.", "success");
      setSetoranList((prev) => prev.filter((item) => item.id !== id));
      if (selectedProgresSiswaId) {
        api.tahfidzProgresSiswa(selectedProgresSiswaId, period?.semesterId).then(setSiswaProgress).catch(() => {});
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menghapus setoran.", "error");
    }
  };

  const handleCreateHalaqah = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHalaqahNama.trim() || !newHalaqahMuhafizId) {
      notify("Nama halaqah dan muhafiz wajib diisi.", "error");
      return;
    }
    try {
      const created = await api.createTahfidzHalaqah({
        nama: newHalaqahNama.trim(),
        muhafizId: newHalaqahMuhafizId,
        semesterId: period?.semesterId,
      });
      setNewHalaqahNama("");
      notify(`Halaqah "${created.nama}" dibuat.`, "success");
      setHalaqahList(await api.tahfidzHalaqah(period?.semesterId));
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal membuat halaqah.", "error");
    }
  };

  const handleSaveAnggota = async () => {
    if (!editingHalaqah) return;
    try {
      await api.updateHalaqahAnggota(editingHalaqah.id, editingAnggotaIds);
      notify("Anggota halaqah diperbarui.", "success");
      setEditingHalaqah(null);
      setHalaqahList(await api.tahfidzHalaqah(period?.semesterId));
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal memperbarui anggota.", "error");
    }
  };

  const handleCreateTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createTahfidzTarget({
        semesterId: period?.semesterId,
        kelasId: targetType === "KELAS" ? targetKelasId : null,
        siswaId: targetType === "SISWA" ? targetSiswaId : null,
        targetAyat,
        keterangan: targetKeterangan.trim() || null,
      });
      setTargetKeterangan("");
      notify("Target tahfidz berhasil disimpan.", "success");
      setTargets(await api.tahfidzTargets(period?.semesterId));
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menyimpan target tahfidz.", "error");
    }
  };

  const handleDeleteTarget = async (id: string) => {
    try {
      await api.deleteTahfidzTarget(id);
      setTargets((prev) => prev.filter((t) => t.id !== id));
      notify("Target dihapus.", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menghapus target.", "error");
    }
  };

  const tabs: { key: TabKey; label: string }[] = isReadOnly
    ? [
        { key: "progres", label: "Progres & Peta 30 Juz" },
        { key: "riwayat", label: "Riwayat Setoran" },
      ]
    : [
        { key: "input", label: "Input Setoran" },
        { key: "progres", label: "Progres & Peta 30 Juz" },
        { key: "riwayat", label: "Riwayat Setoran" },
        ...(isAdmin
          ? [
              { key: "halaqah" as TabKey, label: "Halaqah" },
              { key: "target" as TabKey, label: "Target Tahfidz" },
            ]
          : []),
      ];

  return (
    <PageShell
      eyebrow="MODUL TAHFIDZ"
      title="Tahfidz Al-Qur'an"
      desc="Pencatatan setoran ziyadah & muraja'ah, peta capaian 30 juz, dan target hafalan per semester."
    >
      <div className="tabs" role="tablist" aria-label="Menu Tahfidz">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`tab-btn ${tab === t.key ? "active" : ""}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <CardSkeleton lines={4} />
      ) : (
        <>
          {tab === "input" && !isReadOnly && (
            <form className="card padded stack-form" onSubmit={handleSubmitSetoran}>
              <div className="card-head">
                <div>
                  <h2>Catat Setoran Hafalan</h2>
                  <p>Pilih siswa, rentang ayat, lalu tentukan nilai &amp; status kelulusan.</p>
                </div>
                <span className="score-preview-pill">Nilai Akhir: {previewNilaiAkhir}</span>
              </div>

              <div className="tahfidz-form-section">
                <div className="tahfidz-section-head">
                  <strong>1. Identitas Setoran</strong>
                </div>
                <div className="two-filters">
                  <Field label="Siswa">
                    <select aria-label="Siswa" value={siswaId} onChange={(e) => setSiswaId(e.target.value)} required>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.className})
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Jenis Setoran">
                    <div className="segmented-control" role="group" aria-label="Jenis Setoran">
                      <button
                        type="button"
                        className={jenis === "ZIYADAH" ? "active" : ""}
                        aria-pressed={jenis === "ZIYADAH"}
                        onClick={() => setJenis("ZIYADAH")}
                      >
                        Ziyadah (Baru)
                      </button>
                      <button
                        type="button"
                        className={jenis === "MURAJAAH" ? "active" : ""}
                        aria-pressed={jenis === "MURAJAAH"}
                        onClick={() => setJenis("MURAJAAH")}
                      >
                        Muraja'ah (Ulang)
                      </button>
                    </div>
                  </Field>
                </div>
                <div className={halaqahList.length > 0 ? "two-filters" : "single-filter"}>
                  <Field label="Tanggal Setoran">
                    <input type="date" aria-label="Tanggal Setoran" value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
                  </Field>
                  {halaqahList.length > 0 && (
                    <Field label="Halaqah (Opsional)">
                      <select aria-label="Halaqah" value={halaqahId} onChange={(e) => setHalaqahId(e.target.value)}>
                        <option value="">-- Tanpa Halaqah Khusus --</option>
                        {halaqahList.map((h) => (
                          <option key={h.id} value={h.id}>
                            {h.nama} ({h.muhafiz?.nama || "Muhafiz"})
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}
                </div>
              </div>

              {surahList.length > 0 && (
                <div className="tahfidz-form-section">
                  <div className="tahfidz-section-head">
                    <strong>2. Bacaan (Surah &amp; Ayat)</strong>
                  </div>
                  <SurahAyatPicker
                    surahList={surahList}
                    surahMulaiId={range.surahMulaiId}
                    ayatMulai={range.ayatMulai}
                    surahSelesaiId={range.surahSelesaiId}
                    ayatSelesai={range.ayatSelesai}
                    onChange={setRange}
                  />
                </div>
              )}

              <div className="tahfidz-form-section">
                <div className="tahfidz-section-head">
                  <strong>3. Penilaian &amp; Kelulusan</strong>
                  <div className="preset-chips">
                    <button type="button" className="preset-btn" onClick={() => applyScorePreset(95, "LANCAR")}>
                      Mumtaz · 95
                    </button>
                    <button type="button" className="preset-btn" onClick={() => applyScorePreset(85, "LANCAR")}>
                      Baik · 85
                    </button>
                    <button type="button" className="preset-btn" onClick={() => applyScorePreset(75, "PERLU_PERBAIKAN")}>
                      Cukup · 75
                    </button>
                  </div>
                </div>

                <Field label="Status Kelulusan">
                  <div className="status-pills" role="group" aria-label="Status Kelulusan">
                    <button
                      type="button"
                      className={`status-pill lancar ${statusSetoran === "LANCAR" ? "active" : ""}`}
                      aria-pressed={statusSetoran === "LANCAR"}
                      onClick={() => setStatusSetoran("LANCAR")}
                    >
                      Lancar
                    </button>
                    <button
                      type="button"
                      className={`status-pill perbaikan ${statusSetoran === "PERLU_PERBAIKAN" ? "active" : ""}`}
                      aria-pressed={statusSetoran === "PERLU_PERBAIKAN"}
                      onClick={() => setStatusSetoran("PERLU_PERBAIKAN")}
                    >
                      Perlu Perbaikan
                    </button>
                    <button
                      type="button"
                      className={`status-pill ulang ${statusSetoran === "ULANG" ? "active" : ""}`}
                      aria-pressed={statusSetoran === "ULANG"}
                      onClick={() => setStatusSetoran("ULANG")}
                    >
                      Ulang
                    </button>
                  </div>
                </Field>

                <div className="three-filters">
                  <Field label="Tajwid (30%)">
                    <input type="number" aria-label="Nilai Tajwid" min={0} max={100} value={nilaiTajwid} onChange={(e) => setNilaiTajwid(Number(e.target.value))} />
                  </Field>
                  <Field label="Makhraj (30%)">
                    <input type="number" aria-label="Nilai Makhraj" min={0} max={100} value={nilaiMakhraj} onChange={(e) => setNilaiMakhraj(Number(e.target.value))} />
                  </Field>
                  <Field label="Kelancaran (40%)">
                    <input type="number" aria-label="Nilai Kelancaran" min={0} max={100} value={nilaiKelancaran} onChange={(e) => setNilaiKelancaran(Number(e.target.value))} />
                  </Field>
                </div>

                <Field label="Catatan Muhafiz (Opsional)">
                  <input type="text" placeholder="Contoh: Perhatikan mad thabi'i dan ghunnah" value={catatan} onChange={(e) => setCatatan(e.target.value)} />
                </Field>
              </div>

              <div className="modal-foot" style={{ padding: 0, borderTop: 0, background: "transparent" }}>
                <Button type="submit" icon="check" loading={submitting} disabled={!students.length}>
                  {submitting ? "Menyimpan..." : "Simpan Setoran"}
                </Button>
              </div>
            </form>
          )}

          {tab === "progres" && (
            <div className="stack-form">
              {warnings.length > 0 && (
                <section className="card padded">
                  <div className="card-head">
                    <div>
                      <h2>Peringatan Setoran (&gt;7 Hari Tanpa Setoran)</h2>
                      <p>{warnings.length} siswa perlu perhatian muhafiz/wali kelas</p>
                    </div>
                  </div>
                  <div className="history-list">
                    {warnings.slice(0, 6).map((w) => (
                      <div className="history-row" key={w.siswa.id}>
                        <div>
                          <strong>{w.siswa.nama}</strong>
                          <span>{w.siswa.kelas?.nama || "-"} · {w.alasan}</span>
                        </div>
                        <Badge status="Perlu Perhatian" />
                      </div>
                    ))}
                  </div>
                </section>
              )}

              <section className="card padded">
                <div className="card-head">
                  <div>
                    <h2>Rekap Kelas</h2>
                    <p>Pilih kelas dan klik siswa untuk melihat peta 30 juz</p>
                  </div>
                  {classesList.length > 0 && (
                    <select aria-label="Filter kelas progres" value={selectedKelasId} onChange={(e) => setSelectedKelasId(e.target.value)}>
                      {classesList.map((c) => (
                        <option key={c.id} value={c.id}>{c.nama}</option>
                      ))}
                    </select>
                  )}
                </div>
                {kelasSummary.length === 0 ? (
                  <Empty title="Belum ada rekap kelas" desc="Pilih kelas dengan siswa aktif untuk melihat progres." />
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>NIS</th>
                          <th>Nama Siswa</th>
                          <th>Ayat Hafal</th>
                          <th>Rata-rata Nilai</th>
                          <th>Terakhir Setor</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedKelasSummary.map((row) => (
                          <tr key={row.siswaId}>
                            <td>{row.nis}</td>
                            <td><strong>{row.nama}</strong></td>
                            <td>{row.totalAyat} ayat</td>
                            <td>{row.rataRataNilai}</td>
                            <td>{row.terakhirSetor ? new Date(row.terakhirSetor).toLocaleDateString("id-ID") : "Belum pernah"}</td>
                            <td>
                              <Button variant="secondary" onClick={() => setSelectedProgresSiswaId(row.siswaId)}>
                                Lihat Peta
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <Pagination
                      totalItems={kelasSummary.length}
                      currentPage={safeProgresPage}
                      onPageChange={setProgresPage}
                      itemLabel="siswa"
                    />
                  </div>
                )}
              </section>

              <section className="card padded stack-form">
                <div className="card-head">
                  <div>
                    <h2>Detail Capaian Individu</h2>
                    <p>Peta 30 juz dan progres surah dari total 6.236 ayat Al-Qur'an</p>
                  </div>
                  <select aria-label="Pilih siswa progres" value={selectedProgresSiswaId} onChange={(e) => setSelectedProgresSiswaId(e.target.value)}>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.className})</option>
                    ))}
                  </select>
                </div>

                {loadingProgress ? (
                  <div>Memuat progres siswa...</div>
                ) : !siswaProgress ? (
                  <Empty title="Pilih siswa" desc="Pilih siswa untuk melihat peta hafalan 30 juz." />
                ) : (
                  <>
                    <div className="stats-grid">
                      <StatCard label="Total Ayat Hafal" value={siswaProgress.totalAyat} detail={`${siswaProgress.persentaseTotal}% dari ${siswaProgress.totalAyatQuran} ayat`} icon="book" />
                      <StatCard label="Juz Tuntas" value={siswaProgress.juzTuntas} detail="Dari 30 juz Al-Qur'an" icon="award" tone="blue" />
                      <StatCard label="Surah Tuntas" value={siswaProgress.surahTuntas} detail="Dari 114 surah" icon="check" tone="amber" />
                      <StatCard label="Streak Setoran" value={`${siswaProgress.streakHari} hari`} detail={siswaProgress.terakhirSetor ? `Terakhir ${new Date(siswaProgress.terakhirSetor).toLocaleDateString("id-ID")}` : "Belum ada setoran"} icon="calendar" tone="purple" />
                    </div>

                    {siswaProgress.target && (
                      <div className="target-bar-box">
                        <div className="target-bar-head">
                          <strong>Target Semester: {siswaProgress.totalAyat} / {siswaProgress.target.targetAyat} ayat</strong>
                          <span>{siswaProgress.target.persentaseTarget}%</span>
                        </div>
                        <div className="target-track">
                          <div className="target-fill" style={{ width: `${Math.min(100, siswaProgress.target.persentaseTarget)}%` }} />
                        </div>
                      </div>
                    )}

                    <Peta30Juz perJuz={siswaProgress.perJuz} />
                  </>
                )}
              </section>
            </div>
          )}

          {tab === "riwayat" && (
            <section className="card padded stack-form">
              <div className="card-head">
                <div>
                  <h2>Riwayat Setoran Tahfidz</h2>
                  <p>Daftar setoran terbaru sesuai hak akses Anda</p>
                </div>
              </div>
              <div className="three-filters">
                <Field label="Filter Siswa">
                  <select value={filterSiswaId} onChange={(e) => setFilterSiswaId(e.target.value)}>
                    <option value="">Semua Siswa</option>
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Filter Jenis">
                  <select value={filterJenis} onChange={(e) => setFilterJenis(e.target.value)}>
                    <option value="">Semua Jenis</option>
                    <option value="ZIYADAH">Ziyadah</option>
                    <option value="MURAJAAH">Muraja'ah</option>
                  </select>
                </Field>
              </div>
              {filteredSetoran.length === 0 ? (
                <Empty title="Belum ada riwayat setoran" desc="Catat setoran baru pada tab Input Setoran." />
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Tanggal</th>
                        <th>Siswa</th>
                        <th>Jenis</th>
                        <th>Surah & Ayat</th>
                        <th>Ayat</th>
                        <th>Nilai Akhir</th>
                        <th>Status</th>
                        {!isReadOnly && <th>Aksi</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedSetoran.map((item) => (
                        <tr key={item.id}>
                          <td>{new Date(item.tanggal).toLocaleDateString("id-ID")}</td>
                          <td>
                            <strong>{item.siswa?.nama || "-"}</strong>
                            <div style={{ fontSize: 11, color: "var(--muted)" }}>{item.siswa?.kelas?.nama || ""}</div>
                          </td>
                          <td>{item.jenis}</td>
                          <td>
                            {item.surahMulai?.nama || item.surahMulaiId} : {item.ayatMulai} –{" "}
                            {item.surahSelesai?.nama || item.surahSelesaiId} : {item.ayatSelesai}
                          </td>
                          <td>{item.jumlahAyat}</td>
                          <td><strong>{item.nilaiAkhir}</strong></td>
                          <td><Badge status={STATUS_LABEL[item.status] || item.status} /></td>
                          {!isReadOnly && (
                            <td>
                              <Button variant="danger" onClick={() => handleDeleteSetoran(item.id)}>
                                Hapus
                              </Button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Pagination
                    totalItems={filteredSetoran.length}
                    currentPage={safeRiwayatPage}
                    onPageChange={setRiwayatPage}
                    itemLabel="setoran"
                  />
                </div>
              )}
            </section>
          )}

          {tab === "halaqah" && isAdmin && (
            <div className="stack-form">
              <form className="card padded stack-form" onSubmit={handleCreateHalaqah}>
                <h2>Buat Kelompok Halaqah</h2>
                <div className="three-filters">
                  <Field label="Nama Halaqah">
                    <input type="text" placeholder="Halaqah Al-Fatihah" value={newHalaqahNama} onChange={(e) => setNewHalaqahNama(e.target.value)} required />
                  </Field>
                  <Field label="Muhafiz / Guru Pengampu">
                    <select value={newHalaqahMuhafizId} onChange={(e) => setNewHalaqahMuhafizId(e.target.value)} required>
                      {teachersList.map((g) => (
                        <option key={g.id} value={g.id}>{g.nama}</option>
                      ))}
                    </select>
                  </Field>
                  <div style={{ display: "flex", alignItems: "flex-end" }}>
                    <Button type="submit" icon="plus">Tambah Halaqah</Button>
                  </div>
                </div>
              </form>

              <section className="card padded">
                <h2>Daftar Halaqah</h2>
                {halaqahList.length === 0 ? (
                  <Empty title="Belum ada halaqah" desc="Tambahkan kelompok halaqah dan tugaskan muhafiznya." />
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Nama Halaqah</th>
                          <th>Muhafiz</th>
                          <th>Anggota</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {halaqahList.map((h) => (
                          <tr key={h.id}>
                            <td><strong>{h.nama}</strong></td>
                            <td>{h.muhafiz?.nama || "-"}</td>
                            <td>{h.anggota?.length || 0} siswa</td>
                            <td>
                              <Button
                                variant="secondary"
                                onClick={() => {
                                  setEditingHalaqah(h);
                                  setEditingAnggotaIds((h.anggota || []).map((a) => a.siswaId));
                                }}
                              >
                                Kelola Anggota
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <Pagination
                      totalItems={kelasSummary.length}
                      currentPage={safeProgresPage}
                      onPageChange={setProgresPage}
                      itemLabel="siswa"
                    />
                  </div>
                )}
              </section>

              {editingHalaqah && (
                <section className="card padded stack-form">
                  <div className="card-head">
                    <div>
                      <h2>Anggota {editingHalaqah.nama}</h2>
                      <p>Centang siswa yang tergabung dalam halaqah ini.</p>
                    </div>
                    <Button variant="secondary" onClick={() => setEditingHalaqah(null)}>Tutup</Button>
                  </div>
                  <div className="anggota-checklist">
                    {students.map((s) => {
                      const checked = editingAnggotaIds.includes(s.id);
                      return (
                        <label key={s.id} className="check-chip">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setEditingAnggotaIds((prev) =>
                                e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                              );
                            }}
                          />
                          <span>{s.name} ({s.className})</span>
                        </label>
                      );
                    })}
                  </div>
                  <div>
                    <Button icon="check" onClick={handleSaveAnggota}>Simpan Anggota</Button>
                  </div>
                </section>
              )}
            </div>
          )}

          {tab === "target" && isAdmin && (
            <div className="stack-form">
              <form className="card padded stack-form" onSubmit={handleCreateTarget}>
                <h2>Tetapkan Target Hafalan Semester</h2>
                <div className="four-filters">
                  <Field label="Cakupan Target">
                    <select value={targetType} onChange={(e) => setTargetType(e.target.value as "KELAS" | "SISWA")}>
                      <option value="KELAS">Per Kelas</option>
                      <option value="SISWA">Per Siswa</option>
                    </select>
                  </Field>
                  {targetType === "KELAS" ? (
                    <Field label="Kelas">
                      <select value={targetKelasId} onChange={(e) => setTargetKelasId(e.target.value)}>
                        {classesList.map((c) => (
                          <option key={c.id} value={c.id}>{c.nama}</option>
                        ))}
                      </select>
                    </Field>
                  ) : (
                    <Field label="Siswa">
                      <select value={targetSiswaId} onChange={(e) => setTargetSiswaId(e.target.value)}>
                        {students.map((s) => (
                          <option key={s.id} value={s.id}>{s.name} ({s.className})</option>
                        ))}
                      </select>
                    </Field>
                  )}
                  <Field label="Target Jumlah Ayat">
                    <input type="number" min={1} value={targetAyat} onChange={(e) => setTargetAyat(Number(e.target.value))} required />
                  </Field>
                  <Field label="Keterangan">
                    <input type="text" placeholder="Contoh: Juz 30 tuntas" value={targetKeterangan} onChange={(e) => setTargetKeterangan(e.target.value)} />
                  </Field>
                </div>
                <div>
                  <Button type="submit" icon="plus">Simpan Target</Button>
                </div>
              </form>

              <section className="card padded">
                <h2>Daftar Target Tahfidz</h2>
                {targets.length === 0 ? (
                  <Empty title="Belum ada target" desc="Tambahkan target hafalan per kelas atau per siswa." />
                ) : (
                  <div className="table-wrap">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Sasaran</th>
                          <th>Target Ayat</th>
                          <th>Keterangan</th>
                          <th>Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {targets.map((t) => (
                          <tr key={t.id}>
                            <td><strong>{t.siswa ? `${t.siswa.nama} (${t.siswa.nis})` : `Kelas ${t.kelas?.nama || "-"}`}</strong></td>
                            <td>{t.targetAyat} ayat</td>
                            <td>{t.keterangan || "-"}</td>
                            <td>
                              <Button variant="danger" onClick={() => handleDeleteTarget(t.id)}>Hapus</Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <Pagination
                      totalItems={kelasSummary.length}
                      currentPage={safeProgresPage}
                      onPageChange={setProgresPage}
                      itemLabel="siswa"
                    />
                  </div>
                )}
              </section>
            </div>
          )}
        </>
      )}
    </PageShell>
  );
}
