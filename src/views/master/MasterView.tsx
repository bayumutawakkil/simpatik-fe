import { useEffect, useMemo, useState } from "react";
import { api, type ApiAssignment, type ApiClass, type ApiSubject, type ApiTeacher } from "../../api";
import { Badge, Button, DEFAULT_PAGE_SIZE, Empty, Field, Icon, Modal, PageShell, Pagination } from "../shared";

type MasterType = "teachers" | "classes" | "subjects" | "assignments";
type MasterRecord = ApiTeacher | ApiClass | ApiSubject | ApiAssignment;
type Detail = { title: string; fields: [string, string][] };

const config: Record<MasterType, { eyebrow: string; title: string; detailTitle?: string; desc: string; button: string; heads: string[] }> = {
  teachers: {
    eyebrow: "DATA MASTER",
    title: "Guru dan Akun",
    desc: "Kelola profil guru dan akun pengguna yang terkait.",
    button: "Tambah Guru & Akun",
    heads: ["Nama Guru", "NIP", "Email Akun", "Penugasan"],
  },
  classes: {
    eyebrow: "DATA MASTER",
    title: "Kelas",
    detailTitle: "Detail Data Kelas",
    desc: "Kelola identitas kelas, tahun ajaran, dan wali kelas.",
    button: "Tambah Kelas",
    heads: ["Nama Kelas", "Tingkat", "Tahun Ajaran", "Wali Kelas", "Jumlah Siswa"],
  },
  subjects: {
    eyebrow: "DATA MASTER",
    title: "Mata Pelajaran",
    desc: "Kelola kode mata pelajaran, nama, dan standar KKM.",
    button: "Tambah Mata Pelajaran",
    heads: ["Kode", "Mata Pelajaran", "Standar KKM"],
  },
  assignments: {
    eyebrow: "AKSES GURU",
    title: "Penugasan Guru",
    desc: "Atur guru, kelas, dan mata pelajaran yang menjadi penugasannya.",
    button: "Buat Penugasan",
    heads: ["Guru", "Kelas", "Mata Pelajaran"],
  },
};

function recordId(record: MasterRecord) {
  return record.id;
}

export function MasterPage({
  type,
  notify,
  readOnly = false,
}: {
  type: MasterType;
  notify: (message: string, type?: "success" | "error") => void;
  readOnly?: boolean;
}) {
  const [teachers, setTeachers] = useState<ApiTeacher[]>([]);
  const [classes, setClasses] = useState<ApiClass[]>([]);
  const [subjects, setSubjects] = useState<ApiSubject[]>([]);
  const [assignments, setAssignments] = useState<ApiAssignment[]>([]);
  const [query, setQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState<MasterRecord | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [confirm, setConfirm] = useState<MasterRecord | null>(null);
  const page = config[type];

  const reload = async () => {
    setLoading(true);
    try {
      const [teacherData, classData, subjectData, assignmentData] = await Promise.all([
        api.teachers(),
        api.classes(),
        api.subjects(),
        api.assignments(),
      ]);
      setTeachers(teacherData);
      setClasses(classData);
      setSubjects(subjectData);
      setAssignments(assignmentData);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Gagal memuat data master.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void reload();
  }, [type]);

  const records: MasterRecord[] = type === "teachers"
    ? teachers
    : type === "classes"
      ? classes
      : type === "subjects"
        ? subjects
        : assignments;

  const rows = useMemo(() => records.map((record) => {
    if (type === "teachers") {
      const teacher = record as ApiTeacher;
      return {
        record,
        values: [
          teacher.nama,
          teacher.nip,
          teacher.user?.email || "Belum ada akun",
          `${teacher.penugasan?.length || 0} penugasan`,
        ],
        details: [
          ["Nama", teacher.nama],
          ["NIP", teacher.nip],
          ["Email akun", teacher.user?.email || "Belum ada akun"],
          ["Alamat", teacher.alamat || "—"],
          ["Nomor telepon", teacher.noTelepon || "—"],
          ["Jumlah penugasan", String(teacher.penugasan?.length || 0)],
        ] as [string, string][],
      };
    }
    if (type === "classes") {
      const klass = record as ApiClass;
      return {
        record,
        values: [klass.nama, String(klass.tingkat), klass.tahunAjaran, klass.waliKelas?.nama || "Belum ditentukan", `${klass._count?.siswa ?? 0} siswa`],
        details: [
          ["Nama kelas", klass.nama],
          ["Tingkat", String(klass.tingkat)],
          ["Tahun ajaran", klass.tahunAjaran],
          ["Wali kelas", klass.waliKelas?.nama || "Belum ditentukan"],
          ["Jumlah siswa", String(klass._count?.siswa ?? 0)],
        ] as [string, string][],
      };
    }
    if (type === "subjects") {
      const subject = record as ApiSubject;
      return {
        record,
        values: [subject.kode, subject.nama, Number(subject.kkm).toFixed(2)],
        details: [["Kode", subject.kode], ["Mata pelajaran", subject.nama], ["Standar KKM", String(subject.kkm)]] as [string, string][],
      };
    }
    const assignment = record as ApiAssignment;
    return {
      record,
      values: [assignment.guru?.nama || "—", assignment.kelas?.nama || "Semua kelas", assignment.mapel?.nama || "—"],
      details: [
        ["Guru", assignment.guru?.nama || "—"],
        ["Kelas", assignment.kelas?.nama || "Semua kelas"],
        ["Mata pelajaran", assignment.mapel?.nama || "—"],
        ["Kode mata pelajaran", assignment.mapel?.kode || "—"],
      ] as [string, string][],
    };
  }), [records, type]);

  const filteredRows = rows.filter(({ values }) => values.join(" ").toLowerCase().includes(query.toLowerCase()));
  const safePage = Math.min(currentPage, Math.max(1, Math.ceil(filteredRows.length / DEFAULT_PAGE_SIZE)));
  const paginatedRows = filteredRows.slice((safePage - 1) * DEFAULT_PAGE_SIZE, safePage * DEFAULT_PAGE_SIZE);

  useEffect(() => {
    setCurrentPage(1);
  }, [query, type]);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const text = (key: string) => String(values.get(key) || "").trim();
    setSaving(true);
    try {
      if (type === "teachers") {
        const payload = {
          nip: text("nip"),
          nama: text("nama"),
          alamat: text("alamat"),
          noTelepon: text("noTelepon"),
        };
        if (edit) {
          await api.updateTeacher(edit.id, payload);
        } else {
          await api.createTeacher({ ...payload, email: text("email"), password: text("password") });
        }
      } else if (type === "classes") {
        const payload = {
          nama: text("nama"),
          tingkat: Number(text("tingkat")),
          tahunAjaran: text("tahunAjaran"),
          waliKelasId: text("waliKelasId") || null,
        };
        if (edit) await api.updateClass(edit.id, payload);
        else await api.createClass(payload);
      } else if (type === "subjects") {
        const payload = { kode: text("kode"), nama: text("nama"), kkm: Number(text("kkm")) };
        if (edit) await api.updateSubject(edit.id, payload);
        else await api.createSubject(payload);
      } else {
        await api.createAssignment({
          guruId: text("guruId"),
          kelasId: text("kelasId") || null,
          mataPelajaranId: text("mataPelajaranId"),
        });
      }
      setOpen(false);
      setEdit(null);
      await reload();
      notify(edit ? "Data berhasil diperbarui." : "Data berhasil ditambahkan.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Gagal menyimpan data.", "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirm) return;
    try {
      if (type === "teachers") await api.deleteTeacher(recordId(confirm));
      else if (type === "classes") await api.deleteClass(recordId(confirm));
      else if (type === "subjects") await api.deleteSubject(recordId(confirm));
      else await api.deleteAssignment(recordId(confirm));
      setConfirm(null);
      await reload();
      notify("Data berhasil dihapus.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Gagal menghapus data.", "error");
    }
  };

  const showDetail = (row: (typeof rows)[number]) => {
    setDetail({ title: page.detailTitle ?? `Detail ${page.title}`, fields: row.details });
  };

  return (
    <PageShell
      eyebrow={page.eyebrow}
      title={page.title}
      desc={page.desc}
      action={!readOnly && <Button icon="plus" onClick={() => { setEdit(null); setOpen(true); }}>{page.button}</Button>}
    >
      <div className="card table-card">
        <div className="filterbar">
          <div className="search">
            <Icon name="search" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Cari ${page.title.toLowerCase()}...`} />
          </div>
          <span className="result-count">{loading ? "Memuat data..." : `${filteredRows.length} data`}</span>
        </div>
        {filteredRows.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead><tr>{page.heads.map((heading) => <th key={heading}>{heading}</th>)}<th /></tr></thead>
              <tbody>
                {paginatedRows.map((row) => (
                  <tr key={recordId(row.record)}>
                    {row.values.map((value, index) => <td key={index}>{index === 0 ? <strong>{value}</strong> : value}</td>)}
                    <td>
                      <div className="row-actions">
                        <button onClick={() => showDetail(row)}>Lihat</button>
                        {!readOnly && type !== "assignments" && <button onClick={() => { setEdit(row.record); setOpen(true); }}>Ubah</button>}
                        {!readOnly && <button className="delete" onClick={() => setConfirm(row.record)}>Hapus</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : !loading ? (
          <Empty title={query ? "Data tidak ditemukan" : "Belum ada data"} desc={query ? "Coba ubah kata kunci pencarian." : "Data akan muncul di sini setelah ditambahkan."} />
        ) : null}
        {filteredRows.length > 0 && (
          <Pagination
            totalItems={filteredRows.length}
            currentPage={safePage}
            onPageChange={setCurrentPage}
            itemLabel="data"
          />
        )}
      </div>

      {open && (
        <Modal
          title={edit ? `Ubah ${page.title}` : page.button}
          onClose={() => { setOpen(false); setEdit(null); }}
          footer={<><Button variant="secondary" onClick={() => { setOpen(false); setEdit(null); }}>Batal</Button><Button disabled={saving} onClick={() => {
            const form = document.getElementById("master-form");
            if (form instanceof HTMLFormElement) form.requestSubmit();
          }}>{saving ? "Menyimpan..." : "Simpan"}</Button></>}
        >
          <form id="master-form" onSubmit={submit} className="form-grid">
            {type === "teachers" && (
              <>
                <Field label="Nama lengkap"><input name="nama" required defaultValue={(edit as ApiTeacher | null)?.nama} /></Field>
                <Field label="NIP"><input name="nip" required defaultValue={(edit as ApiTeacher | null)?.nip} /></Field>
                {!edit && <Field label="Email akun"><input name="email" type="email" required /></Field>}
                {!edit && <Field label="Password awal"><input name="password" type="password" minLength={8} required /></Field>}
                <Field label="Nomor telepon"><input name="noTelepon" defaultValue={(edit as ApiTeacher | null)?.noTelepon || ""} /></Field>
                <Field label="Alamat"><input name="alamat" defaultValue={(edit as ApiTeacher | null)?.alamat || ""} /></Field>
              </>
            )}
            {type === "classes" && (
              <>
                <Field label="Nama kelas"><input name="nama" required placeholder="Contoh: X IPA 1" defaultValue={(edit as ApiClass | null)?.nama} /></Field>
                <Field label="Tingkat"><input name="tingkat" type="number" min="1" max="12" required placeholder="Contoh: 10" defaultValue={(edit as ApiClass | null)?.tingkat} /></Field>
                <Field label="Tahun ajaran"><input name="tahunAjaran" required pattern="\d{4}/\d{4}" placeholder="2026/2027" defaultValue={(edit as ApiClass | null)?.tahunAjaran} /></Field>
                <Field label="Wali kelas (opsional)">
                  <select name="waliKelasId" defaultValue={(edit as ApiClass | null)?.waliKelasId || ""}>
                    <option value="">Belum ditentukan</option>
                    {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.nama}</option>)}
                  </select>
                </Field>
              </>
            )}
            {type === "subjects" && (
              <>
                <Field label="Kode mata pelajaran"><input name="kode" required maxLength={10} placeholder="Contoh: MTK" defaultValue={(edit as ApiSubject | null)?.kode} /></Field>
                <Field label="Nama mata pelajaran"><input name="nama" required maxLength={100} placeholder="Contoh: Matematika" defaultValue={(edit as ApiSubject | null)?.nama} /></Field>
                <Field label="Standar KKM"><input name="kkm" type="number" min="0" max="100" step="0.01" required defaultValue={(edit as ApiSubject | null)?.kkm ?? 75} /></Field>
              </>
            )}
            {type === "assignments" && (
              <>
                <Field label="Guru">
                  <select name="guruId" required defaultValue="">
                    <option value="" disabled>Pilih guru</option>
                    {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.nama}</option>)}
                  </select>
                </Field>
                <Field label="Kelas (opsional)">
                  <select name="kelasId" defaultValue="">
                    <option value="">Semua kelas</option>
                    {classes.map((klass) => <option key={klass.id} value={klass.id}>{klass.nama}</option>)}
                  </select>
                  <small className="muted">Kosongkan jika penugasan berlaku untuk semua kelas.</small>
                </Field>
                <Field label="Mata pelajaran">
                  <select name="mataPelajaranId" required defaultValue="">
                    <option value="" disabled>Pilih mata pelajaran</option>
                    {subjects.map((subject) => <option key={subject.id} value={subject.id}>{subject.kode} · {subject.nama}</option>)}
                  </select>
                </Field>
              </>
            )}
          </form>
        </Modal>
      )}

      {detail && (
        <Modal title={detail.title} onClose={() => setDetail(null)} footer={<Button variant="secondary" onClick={() => setDetail(null)}>Tutup</Button>}>
          <div className="detail-grid">
            {detail.fields.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
          </div>
        </Modal>
      )}

      {confirm && (
        <Modal title="Hapus data?" onClose={() => setConfirm(null)} footer={<><Button variant="secondary" onClick={() => setConfirm(null)}>Batal</Button><Button variant="danger" onClick={() => void remove()}>Ya, hapus</Button></>}>
          <p>Data akan dihapus atau dinonaktifkan. Jika masih digunakan oleh data lain, server akan menolak penghapusan.</p>
        </Modal>
      )}
    </PageShell>
  );
}
