import { useState } from "react";
import { api } from "../../api";
import type { Role } from "../../models/app";
import { getRoleLabel, getUserDisplayName, getUserInitials, getUserUsername, readStoredUser, type SessionUser } from "../../utils/user";
import { Badge, Button, Field, Icon, PageShell } from "../shared";

export function SecurityPage({
  role,
  user,
  logout,
  notify,
}: {
  role: Role;
  user?: SessionUser | null;
  logout: () => void;
  notify: (m: string) => void;
}) {
  const [old, setOld] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");

  const resolvedUser = user ?? readStoredUser();
  const displayName = getUserDisplayName(resolvedUser, role);
  const roleLabel = getRoleLabel(role);
  const initials = getUserInitials(displayName);
  const username = getUserUsername(resolvedUser);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (next !== confirm) return setError("Konfirmasi password baru tidak cocok.");
    if (next.length < 8 || !/[a-zA-Z]/.test(next) || !/[0-9]/.test(next)) {
      return setError("Password baru minimal 8 karakter dan memuat huruf serta angka.");
    }
    try {
      await api.changePassword(old, next);
      setError("");
      setOld("");
      setNext("");
      setConfirm("");
      notify("Password berhasil diubah.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah password.");
    }
  };

  return (
    <PageShell eyebrow="PENGATURAN" title="Akun dan Keamanan" desc="Kelola informasi akun dan keamanan akses Anda.">
      <div className="settings-grid">
        <div className="card account-card">
          <div className="profile-head">
            <div className="avatar profile" aria-hidden="true">{initials}</div>
            <div>
              <h2>{displayName}</h2>
              <p>{roleLabel}</p>
              <Badge status={roleLabel} />
            </div>
          </div>
          <div className="account-info">
            <div><span>Username</span><strong>{username}</strong></div>
            <div><span>Peran</span><strong>{roleLabel}</strong></div>
            <div><span>Status akun</span><strong>Aktif</strong></div>
            {/* TODO: Tampilkan waktu login terakhir dari API jika field lastLogin tersedia di /auth/me */}
            <div><span>Login terakhir</span><strong>–</strong></div>
          </div>
          <Button variant="danger" icon="logout" onClick={logout}>Keluar dari Akun</Button>
        </div>
        <form className="card password-card" onSubmit={save}>
          <div className="card-head">
            <div><h2>Ubah Password</h2><p>Gunakan kombinasi yang kuat dan mudah Anda ingat.</p></div>
          </div>
          <Field label="Password lama"><input type="password" value={old} onChange={e => setOld(e.target.value)} required /></Field>
          <Field label="Password baru"><input type="password" value={next} onChange={e => setNext(e.target.value)} required /><small>Minimal 8 karakter.</small></Field>
          <Field label="Konfirmasi password baru"><input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required /></Field>
          {error && <div className="alert error" role="alert"><Icon name="alert" /><span>{error}</span></div>}
          <Button type="submit">Simpan Password Baru</Button>
        </form>
      </div>
    </PageShell>
  );
}
