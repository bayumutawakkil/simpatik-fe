import { useEffect, useState } from "react";
import { api, type ApiStudent, type ApiUserItem } from "../../api";
import { Badge, Button, Empty, Field, PageShell } from "../shared";

export function ParentsView({
  notify,
}: {
  notify: (message: string, type?: "success" | "error") => void;
}) {
  const [parents, setParents] = useState<ApiUserItem[]>([]);
  const [students, setStudents] = useState<ApiStudent[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [waliList, setWaliList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Create user ORANG_TUA
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Link wali
  const [linkUserId, setLinkUserId] = useState("");
  const [hubungan, setHubungan] = useState<"AYAH" | "IBU" | "WALI">("AYAH");

  // CSV Import
  const [csvText, setCsvText] = useState("nis,nama,email,hubungan\n2024001,Bapak Aulia,bapak.aulia@simpatik.local,AYAH");
  const [importResult, setImportResult] = useState<{ akunBaru: any[]; gagal: any[] } | null>(null);

  const reload = async () => {
    setLoading(true);
    try {
      const [userList, studentList] = await Promise.all([
        api.users("ORANG_TUA"),
        api.students(),
      ]);
      setParents(userList);
      setStudents(studentList);
      if (userList.length && !linkUserId) setLinkUserId(userList[0].id);
      if (studentList.length && !selectedStudentId) setSelectedStudentId(studentList[0].id);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal memuat data orang tua.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reload();
  }, []);

  useEffect(() => {
    if (!selectedStudentId) return;
    api.studentWali(selectedStudentId).then(setWaliList).catch(() => setWaliList([]));
  }, [selectedStudentId]);

  const createParentUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.createUser({ name, email, password, role: "ORANG_TUA", mustChangePassword: true });
      setName("");
      setEmail("");
      setPassword("");
      notify("Akun orang tua berhasil dibuat.");
      await reload();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal membuat akun orang tua.", "error");
    } finally {
      setSaving(false);
    }
  };

  const linkWali = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkUserId || !selectedStudentId) return;
    setSaving(true);
    try {
      await api.createWaliSiswa({ userId: linkUserId, siswaId: selectedStudentId, hubungan });
      notify("Wali siswa berhasil dihubungkan.");
      setWaliList(await api.studentWali(selectedStudentId));
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menghubungkan wali siswa.", "error");
    } finally {
      setSaving(false);
    }
  };

  const removeWali = async (id: string) => {
    try {
      await api.deleteWaliSiswa(id);
      notify("Tautan wali siswa dihapus.");
      setWaliList(await api.studentWali(selectedStudentId));
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menghapus tautan wali.", "error");
    }
  };

  const importCsv = async () => {
    setSaving(true);
    try {
      const res = await api.importParentsCsv(csvText);
      setImportResult({ akunBaru: res.akunBaru, gagal: res.gagal });
      notify(`${res.berhasil.length} baris berhasil diimpor.`);
      await reload();
      if (selectedStudentId) setWaliList(await api.studentWali(selectedStudentId));
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal mengimpor CSV orang tua.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      eyebrow="DATA MASTER"
      title="Akun Orang Tua & Wali Siswa"
      desc="Kelola akun orang tua, tautkan wali dengan siswa, atau impor massal dari CSV."
    >
      <div className="dashboard-grid">
        <section className="card padded">
          <h2>Buat Akun Orang Tua</h2>
          <form onSubmit={createParentUser} className="stack-form">
            <Field label="Nama Lengkap">
              <input value={name} onChange={(e) => setName(e.target.value)} required />
            </Field>
            <Field label="Email">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </Field>
            <Field label="Password Awal (wajib ganti saat login pertama)">
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </Field>
            <Button type="submit" icon="plus" disabled={saving}>Buat Akun Orang Tua</Button>
          </form>
        </section>

        <section className="card padded">
          <h2>Hubungkan Wali ke Siswa</h2>
          <form onSubmit={linkWali} className="stack-form">
            <Field label="Siswa">
              <select value={selectedStudentId} onChange={(e) => setSelectedStudentId(e.target.value)}>
                {students.map((s) => <option key={s.id} value={s.id}>{s.nama} ({s.nis})</option>)}
              </select>
            </Field>
            <Field label="Akun Orang Tua">
              <select value={linkUserId} onChange={(e) => setLinkUserId(e.target.value)}>
                {parents.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.email})</option>)}
              </select>
            </Field>
            <Field label="Hubungan">
              <select value={hubungan} onChange={(e) => setHubungan(e.target.value as any)}>
                <option value="AYAH">AYAH</option>
                <option value="IBU">IBU</option>
                <option value="WALI">WALI</option>
              </select>
            </Field>
            <Button type="submit" icon="link" disabled={saving || !parents.length || !students.length}>Hubungkan Wali</Button>
          </form>

          <div style={{ marginTop: 16 }}>
            <h3>Wali Terdaftar untuk Siswa Terpilih</h3>
            {loading ? (
              <div className="empty-small">Memuat...</div>
            ) : waliList.length === 0 ? (
              <Empty title="Belum ada wali terhubung" desc="Hubungkan akun orang tua di atas." />
            ) : (
              <div className="history-list">
                {waliList.map((w) => (
                  <div className="history-row" key={w.id}>
                    <div>
                      <strong>{w.user?.name}</strong>
                      <span>{w.user?.email} · {w.hubungan}</span>
                    </div>
                    <Button variant="danger" onClick={() => removeWali(w.id)}>Hapus</Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="card padded" style={{ marginTop: 16 }}>
        <h2>Impor Massal Akun Orang Tua (CSV)</h2>
        <p className="muted">Format kolom: <code>nis,nama,email,hubungan</code> (hubungan: AYAH / IBU / WALI). Password sementara acak akan dibuat otomatis.</p>
        <textarea rows={4} value={csvText} onChange={(e) => setCsvText(e.target.value)} style={{ width: "100%", padding: 10, borderRadius: 8, border: "1px solid var(--line)" }} />
        <div style={{ marginTop: 12 }}>
          <Button icon="check" onClick={importCsv} disabled={saving}>Proses Impor CSV</Button>
        </div>
        {importResult && (
          <div style={{ marginTop: 16 }}>
            {importResult.akunBaru.length > 0 && (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>NIS</th><th>Nama</th><th>Email</th><th>Password Sementara</th></tr></thead>
                  <tbody>
                    {importResult.akunBaru.map((a, idx) => (
                      <tr key={idx}>
                        <td>{a.nis}</td>
                        <td>{a.nama}</td>
                        <td>{a.email}</td>
                        <td><code>{a.temporaryPassword}</code></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {importResult.gagal.length > 0 && (
              <div className="history-list" style={{ marginTop: 8 }}>
                {importResult.gagal.map((g, i) => (
                  <div className="history-row" key={i}>
                    <span>Baris {g.baris}: {g.alasan}</span>
                    <Badge status="Perlu Revisi" />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </PageShell>
  );
}
