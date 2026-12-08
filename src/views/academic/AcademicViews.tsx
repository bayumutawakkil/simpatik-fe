import { useEffect, useMemo, useState } from "react";
import type React from "react";
import type { Student } from "../../models/app";
import { Badge, Button, DEFAULT_PAGE_SIZE, Empty, Field, Icon, PageShell, Pagination } from "../shared";
import { MiniChart } from "../dashboard/DashboardView";
import { api, type ApiAttendance, type ApiClass, type ApiGrade, type ApiSubject } from "../../api";
import { formatIndonesianDateFromIso, formatIsoDate, getCurrentAcademicPeriod, type AcademicPeriod } from "../../utils/period";

const JENIS_NILAI_OPTIONS = ["HARIAN", "TUGAS", "UTS", "UAS"] as const;
const ATTENDANCE_LABELS = ["Hadir", "Sakit", "Izin", "Alpa"] as const;

export function GradesPage({
  students,
  setStudents,
  notify,
  readOnly = false,
  period,
}: {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  notify: (m: string, type?: "success" | "error") => void;
  readOnly?: boolean;
  period?: AcademicPeriod;
}) {
  const isDemo = import.meta.env.VITE_DEMO === "true";
  const activePeriod = period ?? getCurrentAcademicPeriod();

  const [classes, setClasses] = useState<ApiClass[]>([]);
  const [subjects, setSubjects] = useState<ApiSubject[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [selectedJenis, setSelectedJenis] = useState<string>("HARIAN");
  const [selectedAssessment, setSelectedAssessment] = useState<string>(activePeriod.fullLabel);

  const [gradeIdByStudent, setGradeIdByStudent] = useState<Record<string, string>>({});
  const [values, setValues] = useState<Record<string, string>>({});
  const [initialValues, setInitialValues] = useState<Record<string, string>>({});
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [loadingGrades, setLoadingGrades] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSelectedAssessment(activePeriod.fullLabel);
  }, [activePeriod.fullLabel]);

  useEffect(() => {
    let active = true;
    setLoadingMeta(true);
    setLoadError(null);
    Promise.all([api.classes(), api.subjects()])
      .then(([classList, subjectList]) => {
        if (!active) return;
        setClasses(classList);
        setSubjects(subjectList);
        if (classList.length && !selectedClassId) {
          setSelectedClassId(classList[0].id);
        }
        if (subjectList.length && !selectedSubjectId) {
          setSelectedSubjectId(subjectList[0].id);
        }
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Gagal memuat data kelas dan mata pelajaran.";
        setLoadError(msg);
        if (isDemo) {
          const fallbackClasses: ApiClass[] = [{ id: "demo-kelas-a", nama: "Kelas A", tingkat: 1, tahunAjaran: "2026/2027" }];
          const fallbackSubjects: ApiSubject[] = [
            { id: "1", kode: "MTK", nama: "Matematika", kkm: 75 },
            { id: "2", kode: "IPA", nama: "IPA", kkm: 75 },
          ];
          setClasses(fallbackClasses);
          setSubjects(fallbackSubjects);
          setSelectedClassId(fallbackClasses[0].id);
          setSelectedSubjectId(fallbackSubjects[0].id);
        } else {
          notify(msg, "error");
        }
      })
      .finally(() => {
        if (active) setLoadingMeta(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentClass = classes.find((c) => c.id === selectedClassId);
  const currentSubject = subjects.find((s) => s.id === selectedSubjectId);
  const currentKkm = currentSubject ? Number(currentSubject.kkm) : 75;

  const scoped = useMemo(() => {
    if (!selectedClassId && !currentClass) return students;
    return students.filter(
      (s) => s.classId === selectedClassId || (currentClass && s.className === currentClass.nama)
    );
  }, [students, selectedClassId, currentClass]);

  useEffect(() => {
    setPage(1);
  }, [selectedClassId, selectedSubjectId, selectedJenis]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(scoped.length / DEFAULT_PAGE_SIZE)));
  const paginatedScoped = scoped.slice((safePage - 1) * DEFAULT_PAGE_SIZE, safePage * DEFAULT_PAGE_SIZE);

  const loadGrades = async () => {
    if (!selectedClassId || !selectedSubjectId) return;
    setLoadingGrades(true);
    setLoadError(null);
    try {
      const list: ApiGrade[] = await api.grades({
        kelasId: selectedClassId,
        mataPelajaranId: selectedSubjectId,
        semesterId: activePeriod.semesterId,
        periode: selectedAssessment,
        jenisNilai: selectedJenis,
      });
      const idMap: Record<string, string> = {};
      const valMap: Record<string, string> = {};
      for (const s of scoped) {
        valMap[s.id] = "";
      }
      for (const g of list) {
        idMap[g.siswaId] = g.id;
        valMap[g.siswaId] = String(Number(g.nilai));
      }
      setGradeIdByStudent(idMap);
      setValues(valMap);
      setInitialValues(valMap);
      setDirty(false);
      setErrors([]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memuat nilai dari server.";
      setLoadError(msg);
      if (!isDemo) notify(msg, "error");
    } finally {
      setLoadingGrades(false);
    }
  };

  useEffect(() => {
    void loadGrades();
  }, [selectedClassId, selectedSubjectId, selectedAssessment, selectedJenis, scoped.length]);

  const save = async () => {
    const filledEntries = Object.entries(values).filter(([, v]) => v !== "");
    const bad = filledEntries
      .filter(([, v]) => Number.isNaN(Number(v)) || Number(v) < 0 || Number(v) > 100)
      .map(([k]) => k);
    if (bad.length) {
      setErrors(bad);
      return;
    }

    if (!selectedSubjectId) {
      notify("Pilih mata pelajaran terlebih dahulu.", "error");
      return;
    }

    setSaving(true);
    try {
      const updates: Promise<unknown>[] = [];
      const newItems: {
        siswaId: string;
        mataPelajaranId: string;
        semesterId?: string;
        periode: string;
        jenisNilai: string;
        nilai: number;
        pertemuan: number;
      }[] = [];

      for (const [siswaId, rawVal] of filledEntries) {
        if (rawVal === initialValues[siswaId]) continue;
        const numericVal = Number(rawVal);
        const existingId = gradeIdByStudent[siswaId];
        if (existingId) {
          updates.push(api.updateGrade(existingId, numericVal));
        } else {
          newItems.push({
            siswaId,
            mataPelajaranId: selectedSubjectId,
            semesterId: activePeriod.semesterId,
            periode: selectedAssessment,
            jenisNilai: selectedJenis,
            nilai: numericVal,
            pertemuan: 1,
          });
        }
      }

      if (updates.length) await Promise.all(updates);
      if (newItems.length) await api.saveGradeBatch(newItems);

      setStudents((prev) =>
        prev.map((s) =>
          values[s.id] !== undefined && values[s.id] !== ""
            ? { ...s, current: Number(values[s.id]) }
            : s
        )
      );
      await loadGrades();
      notify("Nilai berhasil disimpan ke server.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menyimpan nilai.", "error");
    } finally {
      setSaving(false);
    }
  };

  const numericScores = scoped
    .map((s) => values[s.id])
    .filter((v) => v !== undefined && v !== "")
    .map(Number);

  const avg = numericScores.length
    ? Math.round((numericScores.reduce((a, v) => a + v, 0) / numericScores.length) * 10) / 10
    : 0;

  const chartData = scoped
    .filter((s) => values[s.id] !== undefined && values[s.id] !== "")
    .slice(0, 6)
    .map((s) => ({ label: s.name.split(" ")[0] || s.name, value: Number(values[s.id]) }));

  return (
    <PageShell
      eyebrow="AKADEMIK"
      title="Nilai Akademik"
      desc={readOnly ? "Lihat rekap nilai akademik seluruh siswa." : "Isi dan perbarui nilai akademik sesuai penugasan Anda."}
      action={!readOnly && dirty ? <span className="unsaved"><span />Perubahan belum disimpan</span> : undefined}
    >
      <div className="card filters-panel">
        <div className="four-filters">
          <Field label="Kelas">
            <select
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              disabled={loadingMeta || !classes.length}
            >
              {classes.length ? (
                classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.nama}</option>
                ))
              ) : (
                <option value="">Memuat kelas...</option>
              )}
            </select>
          </Field>
          <Field label="Mata pelajaran">
            <select
              value={selectedSubjectId}
              onChange={(e) => setSelectedSubjectId(e.target.value)}
              disabled={loadingMeta || !subjects.length}
            >
              {subjects.length ? (
                subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.nama} (KKM: {s.kkm})</option>
                ))
              ) : (
                <option value="">Memuat mapel...</option>
              )}
            </select>
          </Field>
          <Field label="Jenis Nilai">
            <select value={selectedJenis} onChange={(e) => setSelectedJenis(e.target.value)}>
              {JENIS_NILAI_OPTIONS.map((j) => (
                <option key={j} value={j}>{j}</option>
              ))}
            </select>
          </Field>
          <Field label="Periode">
            <select value={selectedAssessment} onChange={(e) => setSelectedAssessment(e.target.value)}>
              <option value={activePeriod.fullLabel}>{activePeriod.fullLabel}</option>
            </select>
          </Field>
        </div>
        <div className="assumption">
          <Icon name="help" />
          <span>Standar KKM Mata Pelajaran saat ini: <strong>{currentKkm}</strong>. Nilai di bawah KKM ditandai status <strong>Tidak Tuntas</strong>.</span>
        </div>
      </div>

      {loadError && (
        <div className="alert error" role="alert">
          <Icon name="alert" />
          <span>{loadError}</span>
        </div>
      )}

      <div className="grade-layout">
        <div className="card table-card">
          <div className="card-head padded">
            <div>
              <h2>Daftar Nilai Siswa</h2>
              <p>{currentClass?.nama || "Kelas"} · {currentSubject?.nama || "Mapel"} (KKM: {currentKkm}) · {selectedJenis} · {selectedAssessment}</p>
            </div>
            <strong>{scoped.length} siswa</strong>
          </div>
          {loadingMeta || loadingGrades ? (
            <div className="empty-small">Memuat daftar nilai siswa...</div>
          ) : scoped.length === 0 ? (
            <Empty title="Belum ada siswa di kelas ini" desc="Pilih kelas lain atau pastikan siswa telah ditempatkan ke kelas ini." />
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Siswa</th><th>NIS</th><th>Nilai saat ini</th><th>Status Ketuntasan</th></tr>
                </thead>
                <tbody>
                  {paginatedScoped.map((s) => {
                    const val = values[s.id] ?? "";
                    const hasVal = val !== "";
                    return (
                      <tr key={s.id}>
                        <td>
                          <div className="student-cell">
                            <div className="avatar" aria-hidden="true">{s.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</div>
                            <span className="student-link">{s.name}</span>
                          </div>
                        </td>
                        <td>{s.nis}</td>
                        <td>
                          <div>
                            <input
                              disabled={readOnly || saving}
                              aria-label={`Nilai ${s.name}`}
                              className={`score-input ${errors.includes(s.id) ? "invalid" : ""}`}
                              type="number"
                              min={0}
                              max={100}
                              placeholder="0–100"
                              value={val}
                              onChange={(e) => {
                                setValues({ ...values, [s.id]: e.target.value });
                                setDirty(true);
                              }}
                            />
                            {errors.includes(s.id) && <small className="field-error" role="alert">Nilai harus 0–100</small>}
                          </div>
                        </td>
                        <td>
                          {!hasVal ? (
                            <Badge status="Belum Diisi" />
                          ) : Number(val) >= currentKkm ? (
                            <Badge status="Tuntas" />
                          ) : (
                            <Badge status="Tidak Tuntas" />
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {!loadingMeta && !loadingGrades && scoped.length > 0 && (
            <Pagination
              totalItems={scoped.length}
              currentPage={safePage}
              onPageChange={setPage}
              itemLabel="siswa"
            />
          )}
          {!readOnly && (
            <div className="savebar">
              <span>{dirty ? "Ada nilai yang berubah. Simpan sebelum berpindah halaman." : "Semua perubahan telah tersimpan."}</span>
              <Button icon="check" onClick={save} disabled={!dirty || saving || !scoped.length}>
                {saving ? "Menyimpan..." : "Simpan Nilai"}
              </Button>
            </div>
          )}
        </div>
        <aside className="card grade-summary">
          <span className="eyebrow">RINGKASAN</span>
          <h2>Rata-rata Kelas</h2>
          <strong className="big-number">{numericScores.length ? avg : "–"}</strong>
          <span className="positive">{numericScores.length} dari {scoped.length} siswa ternilai</span>
          <MiniChart data={chartData} />
          <div className="summary-list">
            <div><span>Nilai tertinggi</span><strong>{numericScores.length ? Math.max(...numericScores) : "–"}</strong></div>
            <div><span>Nilai terendah</span><strong>{numericScores.length ? Math.min(...numericScores) : "–"}</strong></div>
            <div><span>Siswa tuntas (≥ {currentKkm})</span><strong>{numericScores.filter((v) => v >= currentKkm).length} / {scoped.length}</strong></div>
          </div>
        </aside>
      </div>
    </PageShell>
  );
}

export function AttendancePage({
  students,
  setStudents,
  notify,
  readOnly = false,
  period,
}: {
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  notify: (m: string, type?: "success" | "error") => void;
  readOnly?: boolean;
  period?: AcademicPeriod;
}) {
  const isDemo = import.meta.env.VITE_DEMO === "true";

  const [classes, setClasses] = useState<ApiClass[]>([]);
  const [subjects, setSubjects] = useState<ApiSubject[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [tab, setTab] = useState(readOnly ? "Rekap" : "Catat Kehadiran");
  const [meetingDate, setMeetingDate] = useState(() => formatIsoDate());

  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const [existingIds, setExistingIds] = useState<Record<string, string>>({});
  const [historyRecords, setHistoryRecords] = useState<ApiAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([api.classes(), api.subjects()])
      .then(([classList, subjectList]) => {
        if (!active) return;
        setClasses(classList);
        setSubjects(subjectList);
        if (classList.length && !selectedClassId) setSelectedClassId(classList[0].id);
        if (subjectList.length && !selectedSubjectId) setSelectedSubjectId(subjectList[0].id);
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Gagal memuat kelas dan mapel.";
        setLoadError(msg);
        if (!isDemo) notify(msg, "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const currentClass = classes.find((c) => c.id === selectedClassId);
  const scoped = useMemo(() => {
    if (!selectedClassId && !currentClass) return students;
    return students.filter(
      (s) => s.classId === selectedClassId || (currentClass && s.className === currentClass.nama)
    );
  }, [students, selectedClassId, currentClass]);

  useEffect(() => {
    setPage(1);
  }, [selectedClassId, selectedSubjectId, tab]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(scoped.length / DEFAULT_PAGE_SIZE)));
  const paginatedScoped = scoped.slice((safePage - 1) * DEFAULT_PAGE_SIZE, safePage * DEFAULT_PAGE_SIZE);

  const loadAttendanceData = async () => {
    if (!selectedClassId || !selectedSubjectId) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [dayRecords, allRecords] = await Promise.all([
        api.attendance({
          kelasId: selectedClassId,
          mataPelajaranId: selectedSubjectId,
          semesterId: period?.semesterId,
          tanggal: meetingDate,
        }),
        api.attendance({
          kelasId: selectedClassId,
          mataPelajaranId: selectedSubjectId,
          semesterId: period?.semesterId,
        }),
      ]);

      const nextStatuses: Record<string, string> = {};
      const nextIds: Record<string, string> = {};
      for (const rec of dayRecords) {
        const label = rec.status.charAt(0) + rec.status.slice(1).toLowerCase();
        nextStatuses[rec.siswaId] = label;
        nextIds[rec.siswaId] = rec.id;
      }
      setStatuses(nextStatuses);
      setExistingIds(nextIds);
      setHistoryRecords(allRecords);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memuat data kehadiran.";
      setLoadError(msg);
      if (!isDemo) notify(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAttendanceData();
  }, [selectedClassId, selectedSubjectId, meetingDate]);

  const counts = ATTENDANCE_LABELS.map((k) => ({
    k,
    n: Object.values(statuses).filter((x) => x === k).length,
  }));

  const save = async () => {
    if (!selectedSubjectId) {
      notify("Pilih mata pelajaran terlebih dahulu.", "error");
      return;
    }
    const entries = Object.entries(statuses);
    if (!entries.length) {
      notify("Isi minimal satu status kehadiran siswa.", "error");
      return;
    }

    setSaving(true);
    try {
      const updates: Promise<unknown>[] = [];
      const newItems: {
        siswaId: string;
        mataPelajaranId: string;
        semesterId?: string;
        tanggal: string;
        status: string;
      }[] = [];

      for (const [siswaId, label] of entries) {
        const apiStatus = label.toUpperCase();
        const existingId = existingIds[siswaId];
        if (existingId) {
          updates.push(api.updateAttendance(existingId, { status: apiStatus }));
        } else {
          newItems.push({
            siswaId,
            mataPelajaranId: selectedSubjectId,
            semesterId: period?.semesterId,
            tanggal: meetingDate,
            status: apiStatus,
          });
        }
      }

      if (updates.length) await Promise.all(updates);
      if (newItems.length) await api.saveAttendanceBatch(newItems);

      setStudents((prev) =>
        prev.map((s) =>
          statuses[s.id]
            ? {
                ...s,
                attendance:
                  statuses[s.id] === "Hadir"
                    ? Math.min(100, (s.attendance || 100))
                    : Math.max(0, (s.attendance || 100) - 2),
              }
            : s
        )
      );
      await loadAttendanceData();
      notify("Kehadiran berhasil disimpan ke server.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menyimpan kehadiran.", "error");
    } finally {
      setSaving(false);
    }
  };

  const rekapByStudent = useMemo(() => {
    const map = new Map<string, { total: number; hadir: number }>();
    for (const r of historyRecords) {
      const cur = map.get(r.siswaId) ?? { total: 0, hadir: 0 };
      cur.total += 1;
      if (r.status === "HADIR") cur.hadir += 1;
      map.set(r.siswaId, cur);
    }
    return map;
  }, [historyRecords]);

  return (
    <PageShell
      eyebrow="AKADEMIK"
      title="Kehadiran"
      desc={readOnly ? "Lihat rekap kehadiran seluruh siswa." : "Catat kehadiran per pertemuan dengan cepat dan akurat."}
    >
      <div className="tabs">
        {(readOnly ? ["Riwayat", "Rekap"] : ["Catat Kehadiran", "Riwayat", "Rekap"]).map((x) => (
          <button type="button" className={tab === x ? "active" : ""} onClick={() => setTab(x)} key={x}>
            {x}
          </button>
        ))}
      </div>

      <div className="card filters-panel">
        <div className="three-filters">
          <Field label="Kelas">
            <select value={selectedClassId} onChange={(e) => setSelectedClassId(e.target.value)} disabled={!classes.length}>
              {classes.length ? (
                classes.map((c) => <option key={c.id} value={c.id}>{c.nama}</option>)
              ) : (
                <option value="">Memuat kelas...</option>
              )}
            </select>
          </Field>
          <Field label="Mata pelajaran">
            <select value={selectedSubjectId} onChange={(e) => setSelectedSubjectId(e.target.value)} disabled={!subjects.length}>
              {subjects.length ? (
                subjects.map((s) => <option key={s.id} value={s.id}>{s.nama}</option>)
              ) : (
                <option value="">Memuat mapel...</option>
              )}
            </select>
          </Field>
          <Field label="Tanggal pertemuan">
            <input type="date" value={meetingDate} onChange={(e) => setMeetingDate(e.target.value)} />
          </Field>
        </div>
      </div>

      {loadError && (
        <div className="alert error" role="alert">
          <Icon name="alert" />
          <span>{loadError}</span>
        </div>
      )}

      {!readOnly && tab === "Catat Kehadiran" ? (
        <>
          <div className="attendance-summary">
            {counts.map((item, index) => (
              <div className="summary-chip" key={item.k}>
                <span className={`status-color c${index}`} />
                <div><small>{item.k}</small><strong>{item.n}</strong></div>
              </div>
            ))}
            <div className="summary-chip">
              <span className="status-color c4" />
              <div><small>Belum Diisi</small><strong>{Math.max(0, scoped.length - Object.keys(statuses).length)}</strong></div>
            </div>
          </div>
          <div className="card attendance-card">
            <div className="card-head padded">
              <div>
                <h2>Daftar Siswa · {currentClass?.nama || "Kelas"}</h2>
                <p>{formatIndonesianDateFromIso(meetingDate)}</p>
              </div>
              <Button
                variant="secondary"
                icon="check"
                disabled={!scoped.length}
                onClick={() => setStatuses(Object.fromEntries(scoped.map((s) => [s.id, "Hadir"])))}
              >
                Tandai Semua Hadir
              </Button>
            </div>
            {loading ? (
              <div className="empty-small">Memuat daftar kehadiran...</div>
            ) : scoped.length === 0 ? (
              <Empty title="Belum ada siswa di kelas ini" desc="Pilih kelas lain atau pastikan siswa telah ditempatkan." />
            ) : (
              <div className="attendance-list">
                {paginatedScoped.map((s) => (
                  <div className="attendance-row" key={s.id}>
                    <div className="student-cell">
                      <div className="avatar" aria-hidden="true">{s.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</div>
                      <div><strong>{s.name}</strong><span>{s.nis}</span></div>
                    </div>
                    <div className="attendance-options">
                      {ATTENDANCE_LABELS.map((x) => (
                        <button
                          type="button"
                          className={statuses[s.id] === x ? `selected ${x.toLowerCase()}` : ""}
                          onClick={() => setStatuses({ ...statuses, [s.id]: x })}
                          key={x}
                        >
                          {x}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            {!loading && scoped.length > 0 && (
              <Pagination
                totalItems={scoped.length}
                currentPage={safePage}
                onPageChange={setPage}
                itemLabel="siswa"
              />
            )}
            <div className="savebar">
              <span>
                {Object.keys(statuses).length < scoped.length
                  ? `${scoped.length - Object.keys(statuses).length} siswa belum diisi`
                  : "Semua siswa telah diisi"}
              </span>
              <Button onClick={save} disabled={saving || !scoped.length}>
                {saving ? "Menyimpan..." : "Simpan Kehadiran"}
              </Button>
            </div>
          </div>
        </>
      ) : (
        <div className="card">
          {loading ? (
            <div className="empty-small">Memuat rekap kehadiran...</div>
          ) : scoped.length === 0 ? (
            <Empty title="Belum ada data kehadiran" desc="Belum ada data kehadiran tercatat untuk kelas dan mata pelajaran ini." />
          ) : (
            <div className="history-list">
              {paginatedScoped.map((s) => {
                const stats = rekapByStudent.get(s.id) ?? { total: 0, hadir: 0 };
                const pct = stats.total ? Math.round((stats.hadir / stats.total) * 100) : 100;
                return (
                  <div className="history-row" key={s.id}>
                    <div>
                      <strong>{s.name}</strong>
                      <span>{s.className} · {stats.total} pertemuan tercatat</span>
                    </div>
                    <div className="progress">
                      <span><i style={{ width: `${pct}%` }} /></span>
                      <strong className={pct < 75 ? "danger-text" : ""}>{pct}%</strong>
                    </div>
                    {stats.total > 0 && pct < 75 && <Badge status="Kehadiran Rendah" />}
                  </div>
                );
              })}
            </div>
          )}
          {!loading && scoped.length > 0 && (
            <Pagination
              totalItems={scoped.length}
              currentPage={safePage}
              onPageChange={setPage}
              itemLabel="siswa"
            />
          )}
        </div>
      )}
      <div className="assumption page-note">
        <Icon name="help" />
        <span>Catatan perhitungan: persentase = Hadir ÷ pertemuan tercatat. Belum Diisi tidak dihitung; peringatan muncul di bawah 75%.</span>
      </div>
    </PageShell>
  );
}
