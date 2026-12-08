import { useEffect, useState } from "react";
import { api, type ApiMonitoringIndicator } from "../../api";
import type { Achievement, Page, Role, Student } from "../../models/app";
import { formatTodayIndonesian, getCurrentAcademicPeriod, type AcademicPeriod } from "../../utils/period";
import { getUserFirstName, readStoredUser, type SessionUser } from "../../utils/user";
import { Badge, Button, Icon } from "../shared";

export type ChartPoint = { label: string; value: number };

export function StatCard({
  label,
  value,
  detail,
  icon,
  tone = "green",
}: {
  label: string;
  value: string | number;
  detail: string;
  icon: string;
  tone?: string;
}) {
  return (
    <div className="stat-card">
      <div className={`stat-icon tone-${tone}`}>
        <Icon name={icon} />
      </div>
      <div className="stat-label">{label}</div>
      <strong className="stat-value">{value}</strong>
      <span className="stat-detail">{detail}</span>
    </div>
  );
}

export function MiniChart({
  type = "line",
  data = [],
}: {
  type?: "line" | "bar";
  data?: ChartPoint[];
}) {
  if (!data.length) {
    return <div className="empty-small">Belum ada data grafik untuk ditampilkan.</div>;
  }

  if (type === "bar") {
    return (
      <div className="bar-chart">
        {data.map((point, index) => {
          const clamped = Math.max(8, Math.min(100, Math.round(point.value)));
          return (
            <div key={`${point.label}-${index}`} title={`${point.label}: ${point.value}`}>
              <span style={{ height: `${clamped}%` }} />
              <small>{point.label.slice(0, 6)}</small>
            </div>
          );
        })}
      </div>
    );
  }

  const width = 500;
  const height = 150;
  const maxVal = 100;
  const minVal = 0;
  const coords = data.map((point, index) => {
    const x = data.length === 1 ? width / 2 : (index / (data.length - 1)) * width;
    const clamped = Math.max(minVal, Math.min(maxVal, point.value));
    const y = height - 15 - ((clamped - minVal) / (maxVal - minVal)) * (height - 30);
    return { x: Math.round(x), y: Math.round(y), label: point.label };
  });

  const linePath = coords.map((c, idx) => `${idx === 0 ? "M" : "L"}${c.x} ${c.y}`).join(" ");
  const areaPath =
    coords.length > 0
      ? `${linePath} L${coords[coords.length - 1].x} ${height} L${coords[0].x} ${height} Z`
      : "";

  return (
    <div className="line-chart">
      <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#137a5a" stopOpacity=".2" />
            <stop offset="1" stopColor="#137a5a" stopOpacity="0" />
          </linearGradient>
        </defs>
        {areaPath && <path className="area" d={areaPath} />}
        {linePath && <path className="line" d={linePath} />}
      </svg>
      <div className="chart-labels">
        {coords.slice(0, 6).map((c, idx) => (
          <span key={`${c.label}-${idx}`}>{c.label.slice(0, 8)}</span>
        ))}
      </div>
    </div>
  );
}

export function Dashboard({
  role,
  user,
  period,
  students,
  achievements,
  go,
}: {
  role: Role;
  user?: SessionUser | null;
  period?: AcademicPeriod;
  students: Student[];
  achievements: Achievement[];
  go: (p: Page) => void;
}) {
  const activePeriod = period ?? getCurrentAcademicPeriod();
  const resolvedUser = user ?? readStoredUser();
  const firstName = getUserFirstName(resolvedUser, role);

  const [adminSummary, setAdminSummary] = useState<{
    siswa: number;
    guru: number;
    kelas: number;
    prestasi: number;
    prestasiPending: number;
  } | null>(null);
  const [teacherSummary, setTeacherSummary] = useState<{
    kelasDiampu: number;
    mapel: number;
    siswa: number;
  } | null>(null);
  const [stats, setStats] = useState<{ labels: string[]; nilai: number[] } | null>(null);
  const [indicators, setIndicators] = useState<ApiMonitoringIndicator[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const summaryPromise =
      role === "guru" ? api.teacherDashboard() : api.adminDashboard();

    Promise.allSettled([
      summaryPromise,
      api.dashboardStats(),
      api.monitoringIndicators(),
    ])
      .then(([sumRes, statsRes, indRes]) => {
        if (!active) return;
        if (sumRes.status === "fulfilled") {
          if (role === "guru") {
            setTeacherSummary(sumRes.value as { kelasDiampu: number; mapel: number; siswa: number });
          } else {
            setAdminSummary(sumRes.value as { siswa: number; guru: number; kelas: number; prestasi: number; prestasiPending: number });
          }
        }
        if (statsRes.status === "fulfilled" && statsRes.value) {
          setStats(statsRes.value);
        }
        if (indRes.status === "fulfilled" && Array.isArray(indRes.value)) {
          setIndicators(indRes.value);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [role, activePeriod.fullLabel]);

  const studentById = new Map(students.map((s) => [s.id, s]));
  const attentionFromApi = indicators
    .filter((item) => item.status !== "BAIK")
    .map((item) => {
      const student = studentById.get(item.siswaId);
      return {
        id: item.siswaId,
        name: item.nama,
        className: student?.className || "-",
        nis: student?.nis || "-",
        attendance: item.kehadiran,
        rataRata: item.rataRata,
        status: item.status,
      };
    });

  const attention = indicators.length
    ? attentionFromApi
    : students
        .filter((s) => s.current < s.previous || s.attendance < 80)
        .map((s) => ({
          id: s.id,
          name: s.name,
          className: s.className,
          nis: s.nis,
          attendance: s.attendance,
          rataRata: s.current,
          status: (s.attendance < 80 ? "PERHATIAN" : "PERHATIAN") as "PERHATIAN" | "KRITIS",
        }));

  const pending = achievements.filter((a) =>
    role === "admin"
      ? a.status === "Menunggu Verifikasi"
      : role === "guru"
        ? a.status === "Perlu Revisi"
        : a.status === "Terverifikasi"
  );

  const gradeChartData: ChartPoint[] =
    stats && stats.labels.length
      ? stats.labels.slice(0, 8).map((label, idx) => ({
          label: label.split(" ")[0] || label,
          value: Number(stats.nilai[idx] ?? 0),
        }))
      : indicators.slice(0, 8).map((i) => ({
          label: i.nama.split(" ")[0] || i.nama,
          value: i.rataRata,
        }));

  const attendanceChartData: ChartPoint[] = indicators.slice(0, 8).map((i) => ({
    label: i.nama.split(" ")[0] || i.nama,
    value: i.kehadiran,
  }));

  const currentAverage = indicators.length
    ? Math.round((indicators.reduce((sum, i) => sum + i.rataRata, 0) / indicators.length) * 10) / 10
    : students.length
      ? Math.round((students.reduce((sum, student) => sum + student.current, 0) / students.length) * 10) / 10
      : 0;

  const avgAttendance = indicators.length
    ? Math.round((indicators.reduce((sum, i) => sum + i.kehadiran, 0) / indicators.length) * 10) / 10
    : students.length
      ? Math.round((students.reduce((sum, s) => sum + s.attendance, 0) / students.length) * 10) / 10
      : 0;

  const lowAttendanceCount = indicators.length
    ? indicators.filter((i) => i.kehadiran < 75).length
    : students.filter((s) => s.attendance < 80).length;

  const highestAverage = indicators.length
    ? Math.max(...indicators.map((i) => i.rataRata))
    : 0;

  const todayLabel = formatTodayIndonesian();

  const quickActions = (
    <div className="quick-actions">
      <div>
        <strong>Aksi cepat</strong>
        <span>Lanjutkan pekerjaan utama Anda</span>
      </div>
      <Button icon="edit" onClick={() => go("grades")}>Input Nilai</Button>
      <Button variant="secondary" icon="calendar" onClick={() => go("attendance")}>Catat Kehadiran</Button>
      <Button variant="secondary" icon="plus" onClick={() => go("achievements")}>Tambah Prestasi</Button>
    </div>
  );

  const chartsSection = (
    <div className="dashboard-grid">
      <section className="card chart-card">
        <div className="card-head">
          <div>
            <h2>Statistik Nilai Siswa</h2>
            <p>{loading ? "Memuat data nilai..." : "Rata-rata nilai per siswa dari server"}</p>
          </div>
          <Badge status={`Rata-rata ${currentAverage}`} />
        </div>
        <MiniChart data={gradeChartData} />
        <div className="chart-summary">
          <div><span>Rata-rata terkini</span><strong>{currentAverage}</strong></div>
          <div><span>Nilai tertinggi</span><strong>{highestAverage || "–"}</strong></div>
          <div><span>Jumlah siswa</span><strong>{indicators.length || students.length}</strong></div>
        </div>
      </section>
      <section className="card chart-card">
        <div className="card-head">
          <div>
            <h2>Ringkasan Kehadiran</h2>
            <p>{loading ? "Memuat data kehadiran..." : "Persentase kehadiran per siswa"}</p>
          </div>
          <Badge status={lowAttendanceCount > 0 ? "Perlu Perhatian" : "Stabil"} />
        </div>
        <MiniChart type="bar" data={attendanceChartData} />
        <div className="chart-summary">
          <div><span>Rata-rata hadir</span><strong>{avgAttendance}%</strong></div>
          <div><span>Target kehadiran</span><strong>≥ 75%</strong></div>
          <div><span>Di bawah batas</span><strong className={lowAttendanceCount > 0 ? "danger-text" : ""}>{lowAttendanceCount} siswa</strong></div>
        </div>
      </section>
    </div>
  );

  const attentionCard = (
    <section className="card">
      <div className="card-head">
        <div>
          <h2>Siswa Membutuhkan Perhatian</h2>
          <p>Indikator nilai dan kehadiran terkini</p>
        </div>
        <button type="button" className="text-btn" onClick={() => go("monitoring")}>Lihat semua <Icon name="arrow" size={15} /></button>
      </div>
      <div className="people-list">
        {attention.length ? attention.map((s) => (
          <button type="button" className="person-row" key={s.id} onClick={() => go("monitoring")}>
            <div className="avatar" aria-hidden="true">{s.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</div>
            <div className="person-main">
              <strong>{s.name}</strong>
              <span>{s.className} · {s.nis}</span>
            </div>
            <div className="reason">
              <Badge status={s.status === "KRITIS" ? "Kritis" : s.attendance < 75 ? "Kehadiran Rendah" : "Perlu Perhatian"} />
              <small>{s.attendance}% hadir · nilai {s.rataRata}</small>
            </div>
            <Icon name="arrow" size={16} />
          </button>
        )) : <div className="empty-small">Tidak ada siswa yang membutuhkan perhatian saat ini.</div>}
      </div>
    </section>
  );

  const verificationCard = (priority = false) => (
    <section className={priority ? "card priority-card" : "card"}>
      <div className="card-head">
        <div>
          <h2>{role === "admin" ? "Menunggu Verifikasi" : role === "guru" ? "Perlu Direvisi" : "Prestasi Terverifikasi"}</h2>
          <p>Pengajuan prestasi siswa</p>
        </div>
        <button type="button" className="text-btn" onClick={() => go("achievements")}>Lihat semua <Icon name="arrow" size={15} /></button>
      </div>
      <div className="submission-list">
        {pending.length ? pending.map((a) => (
          <button type="button" className="submission-row" key={a.id} onClick={() => go("achievements")}>
            <div className="submission-icon"><Icon name="award" /></div>
            <div><strong>{a.name}</strong><span>{a.student} · {a.level}</span></div>
            <Badge status={a.status} />
          </button>
        )) : <div className="empty-small">Tidak ada pengajuan saat ini.</div>}
      </div>
    </section>
  );

  const totalSiswaVal = adminSummary ? adminSummary.siswa : students.length;
  const totalGuruVal = adminSummary ? adminSummary.guru : "–";
  const totalKelasVal = adminSummary ? adminSummary.kelas : "–";
  const verifiedPrestasiCount = achievements.filter((a) => a.status === "Terverifikasi").length;

  const guruKelasVal = teacherSummary ? teacherSummary.kelasDiampu : new Set(students.map((s) => s.classId || s.className)).size;
  const guruMapelVal = teacherSummary ? teacherSummary.mapel : "–";
  const guruSiswaVal = teacherSummary ? teacherSummary.siswa : students.length;

  return (
    <div className="page">
      <div className="welcome">
        <div>
          <span className="eyebrow">{role === "admin" ? "DASHBOARD ADMIN" : role === "guru" ? "RUANG KERJA GURU" : "DASHBOARD KEPALA SEKOLAH"}</span>
          <h1>Selamat datang, {firstName}</h1>
          <p>Berikut ringkasan aktivitas akademik {activePeriod.fullLabel}.</p>
        </div>
        <div className="date-chip">
          <Icon name="calendar" />
          <div>
            <small>Hari ini</small>
            <strong>{todayLabel}</strong>
          </div>
        </div>
      </div>

      {role === "guru" && quickActions}

      <div className="stats-grid">
        {role !== "guru" ? (
          <>
            <StatCard label="Total Siswa" value={totalSiswaVal} detail={`${totalKelasVal} kelas aktif`} icon="users" />
            <StatCard label="Total Guru" value={totalGuruVal} detail="Terdaftar di sistem" icon="teacher" tone="blue" />
            <StatCard label="Kelas Aktif" value={totalKelasVal} detail={`Semester ${activePeriod.semester}`} icon="class" tone="purple" />
            <StatCard
              label="Prestasi Terverifikasi"
              value={adminSummary ? adminSummary.prestasi - adminSummary.prestasiPending : verifiedPrestasiCount}
              detail={adminSummary ? `${adminSummary.prestasiPending} menunggu verifikasi` : "Tahun ajaran ini"}
              icon="award"
              tone="amber"
            />
          </>
        ) : (
          <>
            <StatCard label="Kelas Diampu" value={guruKelasVal} detail="Sesuai penugasan & wali kelas" icon="class" />
            <StatCard label="Mata Pelajaran" value={guruMapelVal} detail="Penugasan aktif" icon="book" tone="blue" />
            <StatCard label="Siswa Ditangani" value={guruSiswaVal} detail="Dalam cakupan Anda" icon="users" tone="purple" />
            <StatCard
              label="Pengajuan Prestasi"
              value={achievements.length}
              detail={`${achievements.filter((a) => a.status === "Perlu Revisi").length} perlu revisi`}
              icon="award"
              tone="amber"
            />
          </>
        )}
      </div>

      {role === "admin" && verificationCard(true)}

      {chartsSection}

      {role === "admin" ? (
        <div className="dashboard-grid lower single">
          {attentionCard}
        </div>
      ) : (
        <div className="dashboard-grid lower">
          {attentionCard}
          {verificationCard(false)}
        </div>
      )}
    </div>
  );
}
