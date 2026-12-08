import { useEffect, useState } from "react";
import { api, type ApiClass } from "../../api";
import type { Role, Student } from "../../models/app";
import { Badge, Button, DEFAULT_PAGE_SIZE, Empty, Field, Icon, Modal, PageShell, Pagination } from "../shared";
import { mapStudent } from "../../models/data";

export function StudentsPage({
  role,
  students,
  setStudents,
  notify,
}: {
  role: Role;
  students: Student[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  notify: (message: string, type?: "success" | "error") => void;
}) {
  const [query, setQuery] = useState("");
  const [klass, setKlass] = useState("Semua Kelas");
  const [page, setPage] = useState(1);
  const [classes, setClasses] = useState<ApiClass[]>([]);
  const [modal, setModal] = useState(false);
  const [edit, setEdit] = useState<Student | null>(null);
  const [selected, setSelected] = useState<Student | null>(null);
  const [confirm, setConfirm] = useState<Student | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.classes().then(setClasses).catch((error) => {
      notify(error instanceof Error ? error.message : "Gagal memuat daftar kelas.", "error");
    });
  }, []);

  const filtered = students.filter((student) =>
    (klass === "Semua Kelas" || student.className === klass)
    && `${student.name} ${student.nis}`.toLowerCase().includes(query.toLowerCase())
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / DEFAULT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * DEFAULT_PAGE_SIZE, safePage * DEFAULT_PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [query, klass]);

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const text = (key: string) => String(formData.get(key) || "").trim();
    const classId = text("kelasId") || null;
    const payload = {
      nama: text("nama"),
      nis: text("nis"),
      jenisKelamin: text("jenisKelamin"),
      tanggalLahir: text("tanggalLahir"),
      alamat: text("alamat") || undefined,
      namaOrangTua: text("namaOrangTua") || undefined,
      noTelepon: text("noTelepon") || undefined,
      kelasId: classId,
    };

    setSaving(true);
    try {
      const saved = edit
        ? await api.updateStudent(edit.id, payload)
        : await api.createStudent(payload);
      const mapped = mapStudent(saved);
      const selectedClass = classes.find((item) => item.id === classId);
      mapped.className = selectedClass?.nama || "Belum ditempatkan";
      mapped.classId = selectedClass?.id;
      setStudents((current) => edit
        ? current.map((student) => student.id === edit.id ? mapped : student)
        : [mapped, ...current]);
      setModal(false);
      setEdit(null);
      notify(edit ? "Data siswa berhasil diperbarui." : "Data siswa berhasil ditambahkan.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Gagal menyimpan data siswa.", "error");
    } finally {
      setSaving(false);
    }
  };

  const closeForm = () => {
    setModal(false);
    setEdit(null);
  };

  return (
    <PageShell
      eyebrow={role === "admin" ? "DATA MASTER" : "AKADEMIK"}
      title={role === "admin" ? "Siswa" : "Siswa Saya"}
      desc={role === "admin" ? "Kelola identitas dan penempatan kelas siswa." : "Siswa dari kelas dan mata pelajaran yang Anda ampu."}
      action={role === "admin" && <Button icon="plus" onClick={() => setModal(true)}>Tambah Siswa</Button>}
    >
      <div className="card table-card">
        <div className="filterbar">
          <div className="search">
            <Icon name="search" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari nama atau NIS siswa..." aria-label="Cari siswa berdasarkan nama atau NIS" />
          </div>
          <select value={klass} onChange={(event) => setKlass(event.target.value)} aria-label="Filter berdasarkan kelas">
            <option>Semua Kelas</option>
            {classes.map((item) => <option key={item.id}>{item.nama}</option>)}
          </select>
          <span className="result-count" aria-live="polite">{filtered.length} siswa ditemukan</span>
        </div>
        {filtered.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Siswa</th><th>Nomor Induk</th><th>Kelas</th><th>Status</th><th>Ringkasan</th><th /></tr></thead>
              <tbody>
                {paginated.map((student) => (
                  <tr key={student.id}>
                    <td><div className="student-cell"><div className="avatar">{student.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</div><strong>{student.name}</strong></div></td>
                    <td>{student.nis}</td>
                    <td>{student.className}</td>
                    <td><Badge status={student.status} /></td>
                    <td><span className={student.attendance < 80 ? "danger-text" : ""}>Nilai {student.current || "—"} · Hadir {student.attendance || "—"}%</span></td>
                    <td>
                      <div className="row-actions">
                        <button onClick={() => setSelected(student)}>Lihat</button>
                        {role === "admin" && <>
                          <button onClick={() => { setEdit(student); setModal(true); }}>Ubah</button>
                          <button className="delete" onClick={() => setConfirm(student)}>Hapus</button>
                        </>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty title="Siswa tidak ditemukan" desc="Coba ubah kata kunci atau filter kelas yang digunakan." />}
        <Pagination
          totalItems={filtered.length}
          currentPage={safePage}
          onPageChange={setPage}
          itemLabel="siswa"
        />
      </div>

      {modal && (
        <Modal
          title={edit ? "Ubah Data Siswa" : "Tambah Siswa"}
          onClose={closeForm}
          footer={<><Button variant="secondary" onClick={closeForm}>Batal</Button><Button disabled={saving} onClick={() => {
            const form = document.getElementById("student-form");
            if (form instanceof HTMLFormElement) form.requestSubmit();
          }}>{saving ? "Menyimpan..." : "Simpan Data"}</Button></>}
        >
          <form id="student-form" onSubmit={save} className="form-grid">
            <Field label="Nama lengkap"><input name="nama" required maxLength={100} defaultValue={edit?.name} /></Field>
            <Field label="Nomor induk siswa (NIS)"><input name="nis" required maxLength={20} defaultValue={edit?.nis} /></Field>
            <Field label="Jenis kelamin">
              <select name="jenisKelamin" required defaultValue={edit?.gender || ""}>
                <option value="" disabled>Pilih jenis kelamin</option>
                <option value="LAKI_LAKI">Laki-laki</option>
                <option value="PEREMPUAN">Perempuan</option>
              </select>
            </Field>
            <Field label="Tanggal lahir"><input name="tanggalLahir" type="date" required defaultValue={edit?.birthDate || ""} /></Field>
            <Field label="Penempatan kelas">
              <select name="kelasId" defaultValue={edit?.classId || ""}>
                <option value="">Belum ditempatkan</option>
                {classes.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}
              </select>
            </Field>
            <Field label="Nama orang tua/wali"><input name="namaOrangTua" maxLength={100} defaultValue={edit?.parentName || ""} /></Field>
            <Field label="Nomor telepon"><input name="noTelepon" maxLength={20} defaultValue={edit?.phone || ""} /></Field>
            <Field label="Alamat"><input name="alamat" defaultValue={edit?.address || ""} /></Field>
          </form>
        </Modal>
      )}

      {selected && (
        <Modal title="Detail Siswa" onClose={() => setSelected(null)} footer={<Button variant="secondary" onClick={() => setSelected(null)}>Tutup</Button>}>
          <div className="detail-grid">
            <div><span>Nama lengkap</span><strong>{selected.name}</strong></div>
            <div><span>NIS</span><strong>{selected.nis}</strong></div>
            <div><span>Jenis kelamin</span><strong>{selected.gender === "LAKI_LAKI" ? "Laki-laki" : selected.gender === "PEREMPUAN" ? "Perempuan" : "—"}</strong></div>
            <div><span>Tanggal lahir</span><strong>{selected.birthDate || "—"}</strong></div>
            <div><span>Kelas</span><strong>{selected.className}</strong></div>
            <div><span>Orang tua/wali</span><strong>{selected.parentName || "—"}</strong></div>
            <div><span>Nomor telepon</span><strong>{selected.phone || "—"}</strong></div>
            <div><span>Alamat</span><strong>{selected.address || "—"}</strong></div>
          </div>
        </Modal>
      )}

      {confirm && (
        <Modal title="Hapus data siswa?" onClose={() => setConfirm(null)} footer={<><Button variant="secondary" onClick={() => setConfirm(null)}>Batal</Button><Button variant="danger" onClick={async () => {
          try {
            await api.deleteStudent(confirm.id);
            setStudents((current) => current.filter((student) => student.id !== confirm.id));
            setConfirm(null);
            notify("Data siswa berhasil dihapus.");
          } catch (error) {
            notify(error instanceof Error ? error.message : "Gagal menghapus data siswa.", "error");
          }
        }}>Ya, Hapus</Button></>}>
          <div className="confirm-content"><div className="confirm-icon"><Icon name="alert" /></div><p>Data <strong>{confirm.name}</strong> akan dihapus. Tindakan ini tidak dapat dibatalkan.</p></div>
        </Modal>
      )}
    </PageShell>
  );
}
