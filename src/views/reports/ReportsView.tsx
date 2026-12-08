import { useState, useEffect } from "react";
import type { Achievement, Role, Student } from "../../models/app";
import { getAvailableAcademicPeriods, getCurrentAcademicPeriod, type AcademicPeriod } from "../../utils/period";
import { Badge, Button, DEFAULT_PAGE_SIZE, Empty, Field, Icon, PageShell, Pagination } from "../shared";
import { api, type ApiClass, type ApiMatrixReportItem, type ApiSubject } from "../../api";

export function ReportsPage({
  role,
  students,
  achievements,
  notify,
  period,
  periodOptions,
}: {
  role: Role;
  students: Student[];
  achievements: Achievement[];
  notify: (m: string, type?: "success" | "error") => void;
  period?: AcademicPeriod;
  periodOptions?: AcademicPeriod[];
}) {
  const isDemo = import.meta.env.VITE_DEMO === "true";
  const activePeriod = period ?? getCurrentAcademicPeriod();
  const availablePeriods = periodOptions ?? getAvailableAcademicPeriods();

  const [shown, setShown] = useState(false);
  const [type, setType] = useState("Rangkuman Nilai Rombel");
  const [classes, setClasses] = useState<ApiClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedPeriodLabel, setSelectedPeriodLabel] = useState(activePeriod.fullLabel);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.id || "");
  const [matrixData, setMatrixData] = useState<ApiMatrixReportItem[]>([]);
  const [remoteRows, setRemoteRows] = useState<string[][]>([]);
  const [subjects, setSubjects] = useState<ApiSubject[]>([]);
  const [loadingReport, setLoadingReport] = useState(false);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSelectedPeriodLabel(activePeriod.fullLabel);
  }, [activePeriod.fullLabel]);

  useEffect(() => {
    if (!selectedStudentId && students.length) {
      setSelectedStudentId(students[0].id);
    }
  }, [students, selectedStudentId]);

  useEffect(() => {
    api.classes().then(setClasses).catch(() => {});
    api.subjects().then(setSubjects).catch(() => {
      if (isDemo) {
        setSubjects([
          { id: "1", kode: "MTK", nama: "Matematika", kkm: 75 },
          { id: "2", kode: "IPA", nama: "IPA", kkm: 75 },
          { id: "3", kode: "BIN", nama: "B. Indonesia", kkm: 75 },
          { id: "4", kode: "PAI", nama: "Pendidikan Agama", kkm: 75 },
          { id: "5", kode: "PPKN", nama: "PPKn", kkm: 75 },
        ]);
      }
    });
  }, []);

  const selectedPeriodObj = availablePeriods.find((p) => p.fullLabel === selectedPeriodLabel);

  const loadReport = async () => {
    setLoadingReport(true);
    setReportError(null);
    try {
      if (type === "Rangkuman Nilai Rombel") {
        const data = await api.reportMatrix(selectedClassId || undefined, selectedPeriodLabel, selectedPeriodObj?.semesterId);
        setMatrixData(data);
        setShown(true);
      } else if (type === "Data Siswa") {
        const data = await api.reportStudents("json");
        setRemoteRows(
          (data || []).map((s: any) => [
            s.nama || "-",
            s.nis || "-",
            s.kelas?.nama || "-",
            s.jenisKelamin || "-",
            s.noTelepon || "-",
          ])
        );
        setShown(true);
      } else if (type === "Nilai") {
        const data = await api.reportGrades("json");
        setRemoteRows(
          (data || []).map((n: any) => [
            n.siswa?.nama || "-",
            n.siswa?.kelas?.nama || "-",
            n.mapel?.nama || "-",
            String(n.nilai ?? "-"),
            n.periode || "-",
          ])
        );
        setShown(true);
      } else if (type === "Kehadiran") {
        const data = await api.reportAttendance("json");
        setRemoteRows(
          (data || []).map((k: any) => [
            k.siswa?.nama || "-",
            k.mapel?.nama || "-",
            k.tanggal ? new Date(k.tanggal).toLocaleDateString("id-ID") : "-",
            k.status || "-",
          ])
        );
        setShown(true);
      } else {
        const data = await api.reportAchievements("json");
        setRemoteRows(
          (data || []).map((p: any) => [
            p.siswa?.nama || "-",
            p.judul || "-",
            p.bidang || "-",
            p.tingkat || "-",
            p.statusVerifikasi || "-",
          ])
        );
        setShown(true);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memuat laporan dari server.";
      if (isDemo && type === "Rangkuman Nilai Rombel") {
        const fallbackMapels = ["MTK", "IPA", "BIN", "PAI", "PPKN"];
        const fallbackMatrix: ApiMatrixReportItem[] = students.map((s) => {
          const scores: Record<string, number> = {
            MTK: s.current || 80,
            IPA: Math.max(65, (s.current || 75) - 3),
            BIN: Math.min(95, (s.current || 78) + 4),
            PAI: Math.min(98, (s.current || 82) + 5),
            PPKN: Math.max(70, (s.current || 76) - 2),
          };
          const avg = Math.round((Object.values(scores).reduce((a, b) => a + b, 0) / fallbackMapels.length) * 10) / 10;
          const allPass = Object.values(scores).every((v) => v >= 75);
          return {
            id: s.id,
            nama: s.name,
            nis: s.nis,
            kelas: s.className,
            kelasId: s.classId,
            nilaiMapel: scores,
            rataRata: avg,
            statusKetuntasan: allPass ? "Tuntas" : "Tidak Tuntas",
          };
        });
        setMatrixData(fallbackMatrix);
        setShown(true);
      } else {
        setReportError(msg);
        setShown(false);
        notify(msg, "error");
      }
    } finally {
      setLoadingReport(false);
    }
  };

  const subjectList = subjects.length > 0 ? subjects.slice(0, 5) : [];

  const headers =
    type === "Rangkuman Nilai Rombel"
      ? ["Nama Siswa", "NIS", "Kelas", ...subjectList.map((s) => `${s.nama} (${s.kkm})`), "Rata-Rata", "Status Ketuntasan"]
      : type === "Prestasi"
        ? ["Siswa", "Prestasi", "Bidang", "Tingkat", "Status"]
        : type === "Nilai"
          ? ["Siswa", "Kelas", "Mata Pelajaran", "Nilai", "Periode"]
          : type === "Kehadiran"
            ? ["Siswa", "Mata Pelajaran", "Tanggal", "Status"]
            : ["Nama", "NIS", "Kelas", "Jenis Kelamin", "No. Telepon"];

  const rows: string[][] =
    type === "Rangkuman Nilai Rombel"
      ? matrixData.map((m) => [
          m.nama,
          m.nis,
          m.kelas,
          ...subjectList.map((s) => String(m.nilaiMapel[s.kode] ?? "-")),
          String(m.rataRata),
          m.statusKetuntasan,
        ])
      : remoteRows.length
        ? remoteRows
        : isDemo
          ? type === "Prestasi"
            ? achievements.map((a) => [a.student, a.name, a.field, a.level, a.status])
            : students.map((s) => [s.name, s.nis, s.className, s.gender || "-", s.phone || "-"])
          : [];

  const exportCsv = () => {
    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `laporan-simpatik-${type.toLowerCase().replaceAll(" ", "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Laporan CSV berhasil diekspor.");
  };

  const handleDownloadPdf = async () => {
    const targetId = selectedStudentId || students[0]?.id;
    if (!targetId) {
      notify("Pilih siswa terlebih dahulu untuk mencetak rapor.", "error");
      return;
    }
    setLoadingPdf(true);
    try {
      await api.downloadReportPdf(targetId, selectedPeriodLabel, selectedPeriodObj?.semesterId);
      notify("Rapor PDF resmi SDIT Ishlahul Ummah berhasil diunduh.");
    } catch (err: any) {
      notify(err.message || "Gagal mengunduh rapor PDF dari server.", "error");
    } finally {
      setLoadingPdf(false);
    }
  };

  const selectedClassName = classes.find((c) => c.id === selectedClassId)?.nama || "Semua Kelas";
  const safePage = Math.min(page, Math.max(1, Math.ceil(rows.length / DEFAULT_PAGE_SIZE)));
  const paginatedRows = rows.slice((safePage - 1) * DEFAULT_PAGE_SIZE, safePage * DEFAULT_PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [type, selectedClassId, selectedPeriodLabel, rows.length]);

  return (
    <PageShell
      eyebrow="LAPORAN"
      title="Laporan"
      desc={`Tampilkan dan ekspor data ${role === "guru" ? "sesuai penugasan Anda" : "seluruh sekolah"}. ${role === "kepsek" ? "Kepala Sekolah memiliki akses baca dan ekspor rapor." : ""}`}
    >
      <div className="card report-filter">
        <div className="card-head">
          <div>
            <h2>Atur Laporan</h2>
            <p>Pilih jenis laporan dan filter yang diperlukan untuk melihat pratinjau matriks atau cetak rapor.</p>
          </div>
        </div>
        <div className="four-filters">
          <Field label="Jenis laporan">
            <select value={type} onChange={(e) => { setType(e.target.value); setShown(false); setRemoteRows([]); }}>
              <option>Rangkuman Nilai Rombel</option>
              <option>Data Siswa</option>
              <option>Nilai</option>
              <option>Kehadiran</option>
              <option>Prestasi</option>
            </select>
          </Field>
          <Field label="Kelas">
            <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)}>
              <option value="">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.nama}</option>
              ))}
            </select>
          </Field>
          <Field label="Pilih Siswa (Cetak Rapor PDF)">
            <select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.className})</option>
              ))}
            </select>
          </Field>
          <Field label="Periode">
            <select value={selectedPeriodLabel} onChange={(e) => setSelectedPeriodLabel(e.target.value)}>
              {availablePeriods.map((item) => (
                <option key={item.value} value={item.fullLabel}>{item.fullLabel}</option>
              ))}
            </select>
          </Field>
        </div>
        <div className="report-actions">
          <Button variant="ghost" onClick={() => { setShown(false); setReportError(null); }}>Reset Filter</Button>
          <Button onClick={loadReport} disabled={loadingReport}>
            {loadingReport ? "Memuat..." : "Tampilkan Laporan"}
          </Button>
        </div>
      </div>

      {reportError && (
        <div className="alert error" role="alert">
          <Icon name="alert" />
          <span>{reportError}</span>
        </div>
      )}

      {shown ? (
        <div className="card table-card">
          <div className="card-head padded">
            <div>
              <span className="eyebrow">PRATINJAU LAPORAN RESMI</span>
              <h2>{type}</h2>
              <p>
                {type === "Rangkuman Nilai Rombel" ? `Matriks Multi-Mapel · ${selectedClassName}` : selectedClassName} · {selectedPeriodLabel} · {rows.length} baris data
              </p>
            </div>
            <div className="export-actions">
              <Button variant="secondary" icon="download" onClick={exportCsv} disabled={!rows.length}>
                Ekspor CSV
              </Button>
              <Button icon="file" onClick={handleDownloadPdf} disabled={loadingPdf}>
                {loadingPdf ? "Memproses PDF..." : "Ekspor Rapor PDF"}
              </Button>
            </div>
          </div>
          <div className="active-filters">
            <span>Filter aktif:</span>
            <Badge status={selectedClassName} />
            <Badge status={selectedPeriodLabel} />
          </div>
          {rows.length === 0 ? (
            <Empty title="Data laporan kosong" desc="Belum ada data yang sesuai dengan filter yang dipilih." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {headers.map((header) => (
                      <th key={header}>{header}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginatedRows.map((row, index) => (
                    <tr key={index}>
                      {row.map((value, column) => (
                        <td key={`${index}-${column}`}>
                          {column === 0 ? (
                            <strong>{value}</strong>
                          ) : column === row.length - 1 && (value === "Tuntas" || value === "Tidak Tuntas") ? (
                            <Badge status={value} />
                          ) : (
                            value
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {rows.length > 0 && (
            <Pagination
              totalItems={rows.length}
              currentPage={safePage}
              onPageChange={setPage}
              itemLabel="baris"
            />
          )}
        </div>
      ) : (
        <div className="card">
          <Empty
            title="Laporan belum ditampilkan"
            desc="Atur filter di atas, lalu pilih Tampilkan Laporan untuk melihat pratinjau atau gunakan Ekspor Rapor PDF untuk mengunduh dokumen resmi."
          />
        </div>
      )}
    </PageShell>
  );
}
