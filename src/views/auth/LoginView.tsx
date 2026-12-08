import { useId, useState } from "react";
import { api } from "../../api";
import type { Role } from "../../models/app";
import { mapApiRoleToRole, type SessionUser } from "../../utils/user";
import { Button, Field, Icon } from "../shared";

export function Login({ onLogin }: { onLogin: (role: Role, user?: SessionUser) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [usernameError, setUsernameError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [loading, setLoading] = useState(false);

  const usernameHelpId = useId();
  const usernameErrorId = useId();
  const passwordErrorId = useId();
  const formErrorId = useId();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedUsername = username.trim();
    const nextUsernameError = trimmedUsername ? "" : "Username atau email wajib diisi.";
    const nextPasswordError = password ? "" : "Password wajib diisi.";

    setUsernameError(nextUsernameError);
    setPasswordError(nextPasswordError);

    if (nextUsernameError || nextPasswordError) {
      setError("Username dan password wajib diisi.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const user = await api.login(
        trimmedUsername.includes("@") ? trimmedUsername : `${trimmedUsername}@simpatik.local`,
        password
      );
      // TODO(security): Pertimbangkan migrasi penyimpanan token ke cookie HttpOnly jika backend mendukung sesi cookie.
      localStorage.setItem("token", user.accessToken);
      localStorage.setItem("user", JSON.stringify(user.user));
      onLogin(mapApiRoleToRole(user.user.role), user.user);
    } catch (err: any) {
      setError(err.message || "Username atau password tidak sesuai. Silakan coba kembali.");
    } finally {
      setLoading(false);
    }
  };

  const usernameDescribedBy = [
    usernameHelpId,
    usernameError ? usernameErrorId : "",
    error ? formErrorId : "",
  ]
    .filter(Boolean)
    .join(" ");

  const passwordDescribedBy = [
    passwordError ? passwordErrorId : "",
    error ? formErrorId : "",
  ]
    .filter(Boolean)
    .join(" ") || undefined;

  return (
    <div className="login-page">
      <div className="login-brand">
        <div className="brand-lockup">
          <img className="brand-logo" src="/sdit.png" alt="Yayasan Ishlahul Ummah" />
          <div>
            <strong>SIMPATIK</strong>
            <span>Yayasan Ishlahul Ummah</span>
          </div>
        </div>
        <div className="login-copy">
          <span className="login-kicker">Sistem informasi terpadu</span>
          <h1>Pendidikan lebih terarah, dalam satu ruang kerja.</h1>
          <p>Kelola data akademik, pantau perkembangan siswa, dan buat keputusan dengan lebih mudah.</p>
          <div className="login-highlights" aria-label="Fitur utama">
            <span><Icon name="edit" size={14} /> Penilaian &amp; Rapor</span>
            <span><Icon name="sparkles" size={14} /> Tahfidz 30 Juz</span>
            <span><Icon name="users" size={14} /> Portal Orang Tua</span>
          </div>
        </div>
        <div className="login-location">Kota Sawahlunto, Sumatera Barat</div>
      </div>
      <main className="login-panel">
        <div className="login-card">
          <div className="mobile-brand">
            <img className="brand-logo" src="/sdit.png" alt="Yayasan Ishlahul Ummah" />
            <strong>SIMPATIK</strong>
          </div>
          <span className="eyebrow">SELAMAT DATANG</span>
          <h2>Masuk ke akun Anda</h2>
          <p className="muted">Gunakan akun yang telah terdaftar untuk melanjutkan.</p>
          <form onSubmit={submit} noValidate>
            <Field
              label="Username"
              hint="Gunakan username atau email yang diberikan admin sekolah."
              hintId={usernameHelpId}
              error={usernameError}
              errorId={usernameErrorId}
            >
              <input
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (usernameError) setUsernameError("");
                }}
                placeholder="contoh: nama.pengguna atau nama@simpatik.local"
                autoComplete="username"
                autoFocus
                required
                aria-required="true"
                aria-invalid={Boolean(usernameError || error)}
                aria-describedby={usernameDescribedBy}
              />
            </Field>
            <Field
              label="Password"
              error={passwordError}
              errorId={passwordErrorId}
            >
              <div className="input-wrap">
                <input
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (passwordError) setPasswordError("");
                  }}
                  type={show ? "text" : "password"}
                  placeholder="Masukkan password"
                  autoComplete="current-password"
                  required
                  aria-required="true"
                  aria-invalid={Boolean(passwordError || error)}
                  aria-describedby={passwordDescribedBy}
                />
                <button
                  type="button"
                  className="input-icon"
                  aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
                  aria-pressed={show}
                  onClick={() => setShow(!show)}
                >
                  <Icon name={show ? "eye-off" : "eye"} size={17} />
                </button>
              </div>
            </Field>
            {error && (
              <div id={formErrorId} className="alert error" role="alert">
                <Icon name="alert" />
                <span>{error}</span>
              </div>
            )}
            <Button type="submit" loading={loading}>
              {loading ? "Memeriksa akun..." : "Masuk ke SIMPATIK"}
            </Button>
          </form>
          {/* TODO: Tambahkan tautan atau kontak administrator sekolah jika tersedia di konfigurasi atau API. */}
          <p className="login-help">Butuh bantuan? Hubungi administrator sekolah.</p>
        </div>
      </main>
    </div>
  );
}
