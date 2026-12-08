import { useEffect, useState } from "react";
import { api, type ApiBobotNilai, type ApiClass, type ApiSemester, type ApiStudent, type ApiSubject, type ApiTahunAjaran } from "../../api";
import { Badge, Button, Empty, Field, Icon, PageShell } from "../shared";

export function AcademicYearView({
  notify,
}: {
  notify: (message: string, type?: "success" | "error") => void;
}) {
  const [tab, setTab] = useState<"semester" | "naik-kelas" | "bobot">("semester");
  const [years, setYears] = useState<ApiTahunAjaran[]>([]);
  const [semesters, setSemesters] = useState<ApiSemester[]>([]);
  const [classes, setClasses] = useState<ApiClass[]>([]);
  const [subjects, setSubjects] = useState<ApiSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form tambah tahun ajaran
  const [namaTa, setNamaTa] = useState("2027/2028");
  const [tglMulai, setTglMulai] = useState("2027-07-01");
  const [tglSelesai, setTglSelesai] = useState("2028-06-30");

  // Form naik kelas
  const [sourceClassId, setSourceClassId] = useState("");
  const [targetClassId, setTargetClassId] = useState("");
  const [targetSemesterId, setTargetSemesterId] = useState("");
  const [sourceStudents, setSourceStudents] = useState<ApiStudent[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Form bobot nilai
  const [selectedMapelId, setSelectedMapelId] = useState("");
  const [bobot, setBobot] = useState<ApiBobotNilai>({ harian: 20, tugas: 20, uts: 30, uas: 30 });
  const [weightItems, setWeightItems] = useState<ApiBobotNilai[]>([]);

  const reload = async () => {
    setLoading(true);
    try {
      const [taList, semList, clsList, subList, weightRes] = await Promise.all([
        api.academicYears(),
        api.semesters(),
        api.classes(),
        api.subjects(),
        api.gradeWeights(),
      ]);
      setYears(taList);
      setSemesters(semList);
      setClasses(clsList);
      setSubjects(subList);
      setWeightItems(weightRes.items);
      setBobot(weightRes.defaultGlobal);
      if (clsList.length && !sourceClassId) setSourceClassId(clsList[0].id);
      if (clsList.length > 1 && !targetClassId) setTargetClassId(clsList[1].id);
      if (semList.length && !targetSemesterId) {
        const aktif = semList.find((s) => s.isAktif) ?? semList[0];
        setTargetSemesterId(aktif.id);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal memuat data tahun ajaran & semester.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reload();
  }, []);

  useEffect(() => {
    if (!sourceClassId) return;
    api
      .students("", sourceClassId)
      .then((list) => {
        setSourceStudents(list);
        setSelectedIds(list.map((s) => s.id));
      })
      .catch(() => setSourceStudents([]));
  }, [sourceClassId]);

  useEffect(() => {
    const match = weightItems.find((w) => (selectedMapelId ? w.mataPelajaranId === selectedMapelId : w.mataPelajaranId === null));
    if (match) {
      setBobot({ harian: match.harian, tugas: match.tugas, uts: match.uts, uas: match.uas });
    }
  }, [selectedMapelId, weightItems]);

  const handleCreateYear = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.createAcademicYear({ nama: namaTa, tanggalMulai: tglMulai, tanggalSelesai: tglSelesai });
      notify("Tahun ajaran dan semester berhasil ditambahkan.");
      await reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menambahkan tahun ajaran.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleActivate = async (semesterId: string) => {
    setSaving(true);
    try {
      await api.activateSemester(semesterId);
      notify("Semester aktif berhasil diperbarui.");
      await reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal mengaktifkan semester.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handlePromote = async () => {
    if (!selectedIds.length || !targetClassId || !targetSemesterId) {
      notify("Pilih siswa, kelas tujuan, dan semester tujuan.", "error");
      return;
    }
    setSaving(true);
    try {
      const res = await api.promoteStudents({
        siswaIds: selectedIds,
        targetKelasId: targetClassId,
        targetSemesterId,
      });
      notify(`${res.totalDipindahkan} siswa berhasil dipindahkan ke kelas tujuan.`);
      await reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal memproses kenaikan kelas.", "error");
    } finally {
      setSaving(false);
    }
  };

  const totalBobot = Number(bobot.harian) + Number(bobot.tugas) + Number(bobot.uts) + Number(bobot.uas);

  const handleSaveWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalBobot !== 100) {
      notify("Total bobot HARIAN + TUGAS + UTS + UAS harus sama dengan 100%.", "error");
      return;
    }
    setSaving(true);
    try {
      await api.saveGradeWeight({
        mataPelajaranId: selectedMapelId || null,
        harian: Number(bobot.harian),
        tugas: Number(bobot.tugas),
        uts: Number(bobot.uts),
        uas: Number(bobot.uas),
      });
      notify("Bobot nilai berhasil disimpan.");
      await reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menyimpan bobot nilai.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      eyebrow="DATA MASTER"
      title="Tahun Ajaran, Semester & Bobot Nilai"
      desc="Kelola tahun ajaran aktif, riwayat kenaikan kelas, serta bobot komponen nilai akhir."
    >
      <div className="tabs">
        <button type="button" className={tab === "semester" ? "active" : ""} onClick={() => setTab("semester")}>
          Tahun Ajaran & Semester
        </button>
        <button type="button" className={tab === "naik-kelas" ? "active" : ""} onClick={() => setTab("naik-kelas")}>
          Naik Kelas
        </button>
        <button type="button" className={tab === "bobot" ? "active" : ""} onClick={() => setTab("bobot")}>
          Bobot Nilai
        </button>
      </div>

      {loading ? (
        <div className="card"><div className="empty-small">Memuat data akademik...</div></div>
      ) : tab === "semester" ? (
        <div className="dashboard-grid">
          <section className="card table-card">
            <div className="card-head padded">
              <div><h2>Daftar Tahun Ajaran & Semester</h2><p>Hanya satu semester yang dapat berstatus aktif.</p></div>
            </div>
            {years.length === 0 ? (
              <Empty title="Belum ada tahun ajaran" desc="Tambahkan tahun ajaran baru melalui form di samping." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Tahun Ajaran</th><th>Semester</th><th>Status</th><th>Aksi</th></tr></thead>
                  <tbody>
                    {years.flatMap((ta) =>
                      (ta.semester || []).map((sem) => (
                        <tr key={sem.id}>
                          <td><strong>{ta.nama}</strong></td>
                          <td>{sem.nama}</td>
                          <td><Badge status={sem.isAktif ? "Aktif" : "Nonaktif"} /></td>
                          <td>
                            {!sem.isAktif && (
                              <Button variant="secondary" onClick={() => handleActivate(sem.id)} disabled={saving}>
                                Aktifkan
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <section className="card padded">
            <h2>Tambah Tahun Ajaran</h2>
            <form onSubmit={handleCreateYear} className="stack-form">
              <Field label="Nama Tahun Ajaran (YYYY/YYYY)">
                <input value={namaTa} onChange={(e) => setNamaTa(e.target.value)} placeholder="2027/2028" required />
              </Field>
              <Field label="Tanggal Mulai">
                <input type="date" value={tglMulai} onChange={(e) => setTglMulai(e.target.value)} required />
              </Field>
              <Field label="Tanggal Selesai">
                <input type="date" value={tglSelesai} onChange={(e) => setTglSelesai(e.target.value)} required />
              </Field>
              <Button type="submit" icon="plus" disabled={saving}>Tambah Tahun Ajaran</Button>
            </form>
          </section>
        </div>
      ) : tab === "naik-kelas" ? (
        <div className="card padded">
          <h2>Proses Naik Kelas & Riwayat Siswa</h2>
          <div className="three-filters">
            <Field label="Kelas Asal">
              <select value={sourceClassId} onChange={(e) => setSourceClassId(e.target.value)}>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.nama}</option>)}
              </select>
            </Field>
            <Field label="Kelas Tujuan">
              <select value={targetClassId} onChange={(e) => setTargetClassId(e.target.value)}>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.nama}</option>)}
              </select>
            </Field>
            <Field label="Semester Tujuan">
              <select value={targetSemesterId} onChange={(e) => setTargetSemesterId(e.target.value)}>
                {semesters.filter((s) => s.tahunAjaran?.nama !== "0000/0000").map((s) => (
                  <option key={s.id} value={s.id}>{s.tahunAjaran?.nama} · {s.nama}</option>
                ))}
              </select>
            </Field>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Pilih</th><th>NIS</th><th>Nama Siswa</th></tr></thead>
              <tbody>
                {sourceStudents.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(s.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                          )
                        }
                      />
                    </td>
                    <td>{s.nis}</td>
                    <td><strong>{s.nama}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="savebar">
            <span>{selectedIds.length} siswa dipilih untuk dipindahkan</span>
            <Button icon="check" onClick={handlePromote} disabled={saving || !selectedIds.length}>Proses Naik Kelas</Button>
          </div>
        </div>
      ) : (
        <div className="card padded">
          <h2>Konfigurasi Bobot Nilai Akhir</h2>
          <form onSubmit={handleSaveWeight} className="stack-form">
            <Field label="Cakupan Mapel">
              <select value={selectedMapelId} onChange={(e) => setSelectedMapelId(e.target.value)}>
                <option value="">Default Global (Semua Mapel)</option>
                {subjects.map((m) => <option key={m.id} value={m.id}>{m.nama} ({m.kode})</option>)}
              </select>
            </Field>
            <div className="four-filters">
              <Field label="Harian (%)">
                <input type="number" min={0} max={100} value={bobot.harian} onChange={(e) => setBobot({ ...bobot, harian: Number(e.target.value) })} />
              </Field>
              <Field label="Tugas (%)">
                <input type="number" min={0} max={100} value={bobot.tugas} onChange={(e) => setBobot({ ...bobot, tugas: Number(e.target.value) })} />
              </Field>
              <Field label="UTS (%)">
                <input type="number" min={0} max={100} value={bobot.uts} onChange={(e) => setBobot({ ...bobot, uts: Number(e.target.value) })} />
              </Field>
              <Field label="UAS (%)">
                <input type="number" min={0} max={100} value={bobot.uas} onChange={(e) => setBobot({ ...bobot, uas: Number(e.target.value) })} />
              </Field>
            </div>
            <div className="assumption">
              <Icon name="help" />
              <span>Total Bobot Saat Ini: <strong>{totalBobot}%</strong> {totalBobot !== 100 ? "(Harus tepat 100%)" : "(Valid)"}</span>
            </div>
            <Button type="submit" icon="check" disabled={saving || totalBobot !== 100}>Simpan Bobot Nilai</Button>
          </form>
        </div>
      )}
    </PageShell>
  );
}
