import { useEffect, useState } from "react";
import type React from "react";
import { api } from "../../api";
import type { Achievement, Role, Student } from "../../models/app";
import { mapAchievement } from "../../models/data";
import { Badge, Button, DEFAULT_PAGE_SIZE, Empty, Field, Icon, Modal, PageShell, Pagination } from "../shared";
import { StatCard } from "../dashboard/DashboardView";

const fields = [
  ["SAINS", "Sains"],
  ["OLAHRAGA", "Olahraga"],
  ["SENI", "Seni"],
  ["TEKNOLOGI", "Teknologi"],
  ["BAHASA", "Bahasa"],
  ["KEAGAMAAN", "Keagamaan"],
];
const levels = [
  ["SEKOLAH", "Sekolah"],
  ["KECAMATAN", "Kecamatan"],
  ["KABUPATEN", "Kabupaten"],
  ["PROVINSI", "Provinsi"],
  ["NASIONAL", "Nasional"],
  ["INTERNASIONAL", "Internasional"],
];

export function AchievementsPage({
  role,
  achievements,
  setAchievements,
  students,
  notify,
}: {
  role: Role;
  achievements: Achievement[];
  setAchievements: React.Dispatch<React.SetStateAction<Achievement[]>>;
  students: Student[];
  notify: (message: string, type?: "success" | "error") => void;
}) {
  const [status, setStatus] = useState("Semua Status");
  const [selected, setSelected] = useState<Achievement | null>(null);
  const [add, setAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const list = achievements.filter((achievement) =>
    (status === "Semua Status" || achievement.status === status)
    && `${achievement.student} ${achievement.name}`.toLowerCase().includes(query.toLowerCase())
  );

  useEffect(() => {
    setPage(1);
  }, [query, status]);

  const safePage = Math.min(page, Math.max(1, Math.ceil(list.length / DEFAULT_PAGE_SIZE)));
  const paginatedList = list.slice((safePage - 1) * DEFAULT_PAGE_SIZE, safePage * DEFAULT_PAGE_SIZE);

  const update = async (nextStatus: "DITOLAK" | "DIVERIFIKASI") => {
    if (!selected) return;
    try {
      await api.verifyAchievement(
        String(selected.id),
        nextStatus,
        nextStatus === "DITOLAK" ? "Mohon unggah bukti yang lebih jelas dan lengkap." : undefined,
      );
      const label = nextStatus === "DIVERIFIKASI" ? "Terverifikasi" : "Perlu Revisi";
      setAchievements((current) => current.map((item) => item.id === selected.id
        ? { ...item, status: label, note: nextStatus === "DITOLAK" ? "Mohon unggah bukti yang lebih jelas dan lengkap." : item.note }
        : item));
      setSelected(null);
      notify(nextStatus === "DIVERIFIKASI" ? "Prestasi berhasil diverifikasi." : "Pengajuan dikembalikan untuk revisi.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Gagal memperbarui status prestasi.", "error");
    }
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const file = formData.get("evidence");
    const student = students.find((item) => item.id === String(formData.get("siswaId")));
    if (!student) {
      notify("Pilih siswa yang terdaftar terlebih dahulu.", "error");
      return;
    }
    setSaving(true);
    try {
      const saved = await api.createAchievement({
        siswaId: student.id,
        judul: String(formData.get("judul") || "").trim(),
        bidang: String(formData.get("bidang") || ""),
        tingkat: String(formData.get("tingkat") || ""),
        peringkat: String(formData.get("peringkat") || "").trim() || undefined,
        tanggalPerolehan: String(formData.get("tanggalPerolehan") || ""),
        penyelenggara: String(formData.get("penyelenggara") || "").trim() || undefined,
      });
      const mapped = mapAchievement({ ...saved, siswa: { nama: student.name } });
      setAchievements((current) => [mapped, ...current]);
      setAdd(false);

      if (file instanceof File && file.size > 0) {
        try {
          await api.uploadAchievementEvidence(saved.id, file);
          setAchievements((current) => current.map((item) => item.id === saved.id
            ? { ...item, evidence: [file.name] }
            : item));
          notify("Prestasi dan bukti berhasil diajukan.");
        } catch (error) {
          notify(`Prestasi tersimpan, tetapi bukti gagal diunggah: ${error instanceof Error ? error.message : "kesalahan server"}`, "error");
        }
      } else {
        notify("Prestasi berhasil diajukan untuk verifikasi.");
      }
    } catch (error) {
      notify(error instanceof Error ? error.message : "Gagal mengajukan prestasi.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageShell
      eyebrow="PRESTASI SISWA"
      title="Prestasi"
      desc={
        role === "admin"
          ? "Periksa bukti dan verifikasi pengajuan prestasi dari Guru."
          : role === "kepsek"
          ? "Pantau daftar prestasi siswa yang telah diajukan dan diverifikasi."
          : "Ajukan dan pantau status prestasi siswa."
      }
      action={role === "guru" && <Button icon="plus" onClick={() => setAdd(true)}>Tambah Prestasi</Button>}
    >
      <div className="stats-grid compact">
        <StatCard label="Menunggu Verifikasi" value={achievements.filter((item) => item.status === "Menunggu Verifikasi").length} detail="Perlu diperiksa" icon="calendar" tone="amber" />
        <StatCard label="Perlu Revisi" value={achievements.filter((item) => item.status === "Perlu Revisi").length} detail="Menunggu perbaikan" icon="alert" tone="red" />
        <StatCard label="Terverifikasi" value={achievements.filter((item) => item.status === "Terverifikasi").length} detail="Telah disetujui" icon="check" />
      </div>

      <div className="card table-card">
        <div className="filterbar">
          <div className="search"><Icon name="search" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari prestasi atau siswa..." /></div>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option>Semua Status</option><option>Menunggu Verifikasi</option><option>Perlu Revisi</option><option>Terverifikasi</option>
          </select>
        </div>
        {list.length ? (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Siswa</th><th>Prestasi</th><th>Kategori</th><th>Tanggal</th><th>Status</th><th /></tr></thead>
              <tbody>
                {paginatedList.map((achievement) => (
                  <tr key={achievement.id}>
                    <td><strong>{achievement.student}</strong></td>
                    <td><strong>{achievement.name}</strong><small className="cell-sub">{achievement.result}</small></td>
                    <td>{achievement.field} · {achievement.level}</td>
                    <td>{achievement.date}</td>
                    <td><Badge status={achievement.status} /></td>
                    <td><button className="text-btn" onClick={() => setSelected(achievement)}>Lihat detail <Icon name="arrow" size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <Empty title="Belum ada pengajuan" desc="Pengajuan prestasi akan muncul di sini." />}
        {list.length > 0 && (
          <Pagination
            totalItems={list.length}
            currentPage={safePage}
            onPageChange={setPage}
            itemLabel="prestasi"
          />
        )}
      </div>

      {selected && (
        <Modal
          title="Detail Pengajuan Prestasi"
          onClose={() => setSelected(null)}
          footer={role === "admin" && selected.status === "Menunggu Verifikasi" ? <>
            <Button variant="secondary" onClick={() => void update("DITOLAK")}>Kembalikan untuk Revisi</Button>
            <Button onClick={() => void update("DIVERIFIKASI")}>Verifikasi Prestasi</Button>
          </> : undefined}
        >
          <div className="achievement-detail">
            <div className="detail-hero">
              <div className="submission-icon large"><Icon name="award" size={28} /></div>
              <div><Badge status={selected.status} /><h3>{selected.name}</h3><p>{selected.student} · {selected.field} · Tingkat {selected.level}</p></div>
            </div>
            {selected.note && <div className="admin-note"><Icon name="alert" /><div><strong>Catatan Admin</strong><p>{selected.note}</p></div></div>}
            <div className="detail-grid">
              <div><span>Pencapaian</span><strong>{selected.result}</strong></div>
              <div><span>Tanggal kegiatan</span><strong>{selected.date}</strong></div>
              <div><span>Bukti pendukung</span><strong>{selected.evidence?.join(", ") || "Belum ada bukti diunggah"}</strong></div>
              <div><span>Status</span><strong>{selected.status}</strong></div>
            </div>
            {selected.evidence?.map((evidence) => (
              <div className="proof" key={evidence}><Icon name="file" size={32} /><div><strong>{evidence}</strong><span>Bukti pendukung pengajuan</span></div></div>
            ))}
          </div>
        </Modal>
      )}

      {add && (
        <Modal
          title="Tambah Pengajuan Prestasi"
          onClose={() => setAdd(false)}
          footer={<><Button variant="secondary" onClick={() => setAdd(false)}>Batal</Button><Button disabled={saving} onClick={() => {
            const form = document.getElementById("achievement-form");
            if (form instanceof HTMLFormElement) form.requestSubmit();
          }}>{saving ? "Mengirim..." : "Ajukan Prestasi"}</Button></>}
        >
          <form id="achievement-form" onSubmit={submit} className="form-grid">
            <Field label="Siswa">
              <select name="siswaId" required defaultValue="">
                <option value="" disabled>Pilih siswa</option>
                {students.map((student) => <option key={student.id} value={student.id}>{student.name} · {student.nis}</option>)}
              </select>
            </Field>
            <Field label="Nama prestasi"><input name="judul" required maxLength={200} placeholder="Contoh: Juara 1 Tahfiz" /></Field>
            <Field label="Bidang">
              <select name="bidang" required defaultValue=""><option value="" disabled>Pilih bidang</option>{fields.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            </Field>
            <Field label="Tingkat kompetisi">
              <select name="tingkat" required defaultValue=""><option value="" disabled>Pilih tingkat</option>{levels.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            </Field>
            <Field label="Peringkat / pencapaian"><input name="peringkat" maxLength={50} placeholder="Contoh: Juara 1 atau Finalis" /></Field>
            <Field label="Tanggal perolehan"><input name="tanggalPerolehan" type="date" required /></Field>
            <Field label="Penyelenggara"><input name="penyelenggara" maxLength={150} /></Field>
            <Field label="Bukti pendukung (opsional)"><input name="evidence" type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" /></Field>
            <small className="muted">Format PDF/JPG/PNG, maksimal 5 MB.</small>
          </form>
        </Modal>
      )}
    </PageShell>
  );
}
