import { useEffect, useState } from "react";
import { api, type ApiNotification, type ApiNotificationPref, type ApiOrtuChild, type ApiOrtuSummary, type ApiTahfidzProgress } from "../../api";
import type { Page } from "../../models/app";
import type { AcademicPeriod } from "../../utils/period";
import { MiniChart, StatCard } from "../dashboard/DashboardView";
import { Badge, Button, CardSkeleton, Empty, Field, Icon, PageShell, StatCardSkeleton } from "../shared";
import { Peta30Juz } from "../tahfidz/TahfidzView";

function ChildSwitcher({
  childrenList,
  selectedId,
  onSelect,
}: {
  childrenList: ApiOrtuChild[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  if (!childrenList.length) return null;
  return (
    <div className="child-switcher" role="tablist" aria-label="Pilih anak">
      {childrenList.map((child) => (
        <button
          key={child.id}
          type="button"
          role="tab"
          aria-selected={child.id === selectedId}
          className={`child-pill ${child.id === selectedId ? "active" : ""}`}
          onClick={() => onSelect(child.id)}
        >
          <strong>{child.nama}</strong>
          <span>{child.kelas?.nama || "Belum ada kelas"}</span>
        </button>
      ))}
    </div>
  );
}

export function useParentChildren(notify: (m: string, type?: "success" | "error") => void) {
  const [childrenList, setChildrenList] = useState<ApiOrtuChild[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .ortuChildren()
      .then((list) => {
        if (!active) return;
        setChildrenList(list);
        if (list.length) {
          setSelectedChildId((prev) => (prev && list.some((c) => c.id === prev) ? prev : list[0].id));
        }
      })
      .catch((err) => {
        if (!active) return;
        const msg = err instanceof Error ? err.message : "Gagal memuat data anak.";
        setError(msg);
        notify(msg, "error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedChild = childrenList.find((c) => c.id === selectedChildId) ?? childrenList[0] ?? null;

  return { childrenList, selectedChildId, setSelectedChildId, selectedChild, loading, error };
}

export function ParentDashboardView({
  notify,
  period,
  go,
  logout,
}: {
  notify: (m: string, type?: "success" | "error") => void;
  period?: AcademicPeriod;
  go: (p: Page) => void;
  logout: () => void;
}) {
  const { childrenList, selectedChildId, setSelectedChildId, selectedChild, loading, error } = useParentChildren(notify);
  const [summary, setSummary] = useState<ApiOrtuSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  useEffect(() => {
    if (!selectedChildId) return;
    let active = true;
    setLoadingSummary(true);
    api
      .ortuSummary(selectedChildId, period?.semesterId)
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err) => {
        if (active) notify(err instanceof Error ? err.message : "Gagal memuat ringkasan anak.", "error");
      })
      .finally(() => {
        if (active) setLoadingSummary(false);
      });
    return () => {
      active = false;
    };
  }, [selectedChildId, period?.semesterId]);

  return (
    <PageShell
      eyebrow="PORTAL ORANG TUA"
      title="Beranda Perkembangan Anak"
      desc="Pantau nilai akademik, kehadiran, prestasi, dan catatan perkembangan anak Anda."
      action={<Button variant="ghost" icon="logout" onClick={logout}>Keluar</Button>}
    >
      {error && (
        <div className="alert error" role="alert">
          <Icon name="alert" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="stack-form">
          <StatCardSkeleton count={4} />
          <CardSkeleton lines={3} />
        </div>
      ) : !selectedChild ? (
        <div className="card">
          <Empty title="Belum ada anak terhubung" desc="Hubungi admin sekolah untuk menautkan akun Anda dengan data siswa." />
        </div>
      ) : (
        <>
          <ChildSwitcher childrenList={childrenList} selectedId={selectedChildId} onSelect={setSelectedChildId} />

          <div className="card padded ortu-hero">
            <div>
              <span className="eyebrow">{selectedChild.hubungan}</span>
              <h2>{selectedChild.nama}</h2>
              <p>
                NIS {selectedChild.nis} · {selectedChild.kelas?.nama || "Belum ditempatkan"} · Wali Kelas: {selectedChild.waliKelas || "-"}
              </p>
            </div>
            <Badge
              status={
                selectedChild.status === "KRITIS"
                  ? "Kritis"
                  : selectedChild.status === "PERHATIAN"
                    ? "Perlu Perhatian"
                    : "Perkembangan Baik"
              }
            />
          </div>

          <div className="stats-grid">
            <StatCard
              label="Rata-rata Nilai"
              value={loadingSummary ? "..." : summary?.rataRataNilai ?? 0}
              detail="Nilai dipublikasikan"
              icon="book"
            />
            <StatCard
              label="Kehadiran"
              value={loadingSummary ? "..." : `${summary?.persentaseKehadiran ?? 100}%`}
              detail={period?.fullLabel || "Semester aktif"}
              icon="calendar"
              tone="blue"
            />
            <StatCard
              label="Prestasi"
              value={loadingSummary ? "..." : summary?.jumlahPrestasi ?? 0}
              detail="Terverifikasi"
              icon="award"
              tone="amber"
            />
            <StatCard
              label="Tahfidz"
              value={loadingSummary ? "..." : summary?.tahfidz ? `${summary.tahfidz.totalAyat} ayat` : "0 ayat"}
              detail={summary?.tahfidz ? `${summary.tahfidz.juzTuntas} juz tuntas (${summary.tahfidz.persentaseTotal}%)` : "Belum ada setoran"}
              icon="book"
              tone="green"
            />
            <StatCard
              label="Status Rapor"
              value={summary?.raporTerbit ? "Terbit" : "Belum Terbit"}
              detail={summary?.raporTerbit ? "Siap diunduh" : "Menunggu wali kelas"}
              icon="file"
              tone="purple"
            />
          </div>

          <div className="dashboard-grid">
            <section className="card padded">
              <div className="card-head">
                <div><h2>Catatan Guru Terbaru</h2><p>Informasi perkembangan dari sekolah</p></div>
                <button type="button" className="text-btn" onClick={() => go("catatan-anak")}>Lihat semua <Icon name="arrow" size={14} /></button>
              </div>
              {summary?.catatanTerbaru?.length ? (
                <div className="history-list">
                  {summary.catatanTerbaru.map((c) => (
                    <div className="history-row" key={c.id}>
                      <div>
                        <strong>{c.aspek}</strong>
                        <span>{c.isi}</span>
                      </div>
                      <small>{new Date(c.tanggal).toLocaleDateString("id-ID")}</small>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-small">Belum ada catatan guru yang dibagikan.</div>
              )}
            </section>

            <section className="card padded">
              <div className="card-head">
                <div><h2>Akses Cepat</h2><p>Menu informasi anak</p></div>
              </div>
              <div className="ortu-quick-links">
                <Button variant="secondary" icon="book" onClick={() => go("nilai-anak")}>Lihat Rincian Nilai</Button>
                <Button variant="secondary" icon="calendar" onClick={() => go("kehadiran-anak")}>Rekap Kehadiran</Button>
                <Button variant="secondary" icon="award" onClick={() => go("prestasi-anak")}>Daftar Prestasi</Button>
                <Button variant="secondary" icon="book" onClick={() => go("tahfidz-anak")}>Progres Tahfidz</Button>
                <Button icon="file" onClick={() => go("rapor-anak")}>Unduh Rapor PDF</Button>
              </div>
            </section>
          </div>
        </>
      )}
    </PageShell>
  );
}

export function ParentGradesView({
  notify,
  period,
}: {
  notify: (m: string, type?: "success" | "error") => void;
  period?: AcademicPeriod;
}) {
  const { childrenList, selectedChildId, setSelectedChildId, loading } = useParentChildren(notify);
  const [data, setData] = useState<{ perMapel: any[]; trenSemester: { semesterId: string; label: string; rataRata: number }[] }>({
    perMapel: [],
    trenSemester: [],
  });
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (!selectedChildId) return;
    setLoadingData(true);
    api
      .ortuGrades(selectedChildId, period?.semesterId)
      .then(setData)
      .catch((err) => notify(err instanceof Error ? err.message : "Gagal memuat nilai anak.", "error"))
      .finally(() => setLoadingData(false));
  }, [selectedChildId, period?.semesterId]);

  return (
    <PageShell eyebrow="AKADEMIK ANAK" title="Nilai Anak" desc="Rekap nilai mata pelajaran yang telah dipublikasikan.">
      <ChildSwitcher childrenList={childrenList} selectedId={selectedChildId} onSelect={setSelectedChildId} />
      {loading || loadingData ? (
        <CardSkeleton lines={4} />
      ) : (
        <div className="dashboard-grid">
          <section className="card table-card">
            <div className="card-head padded">
              <div><h2>Nilai Per Mata Pelajaran</h2><p>{period?.fullLabel || "Semua semester"}</p></div>
            </div>
            {data.perMapel.length === 0 ? (
              <Empty title="Belum ada nilai dipublikasikan" desc="Nilai akan tampil setelah dipublikasikan oleh guru atau wali kelas." />
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Mata Pelajaran</th><th>KKM</th><th>Nilai Akhir</th><th>Status</th></tr></thead>
                  <tbody>
                    {data.perMapel.map((m) => (
                      <tr key={m.mataPelajaranId}>
                        <td><strong>{m.nama}</strong><small className="cell-sub">{m.kode}</small></td>
                        <td>{m.kkm}</td>
                        <td><strong>{m.nilaiAkhir}</strong></td>
                        <td><Badge status={m.tuntas ? "Tuntas" : "Tidak Tuntas"} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <section className="card padded">
            <h2>Tren Nilai Antarsemester</h2>
            <MiniChart data={data.trenSemester.map((t) => ({ label: t.label, value: t.rataRata }))} />
          </section>
        </div>
      )}
    </PageShell>
  );
}

export function ParentAttendanceView({
  notify,
  period,
}: {
  notify: (m: string, type?: "success" | "error") => void;
  period?: AcademicPeriod;
}) {
  const { childrenList, selectedChildId, setSelectedChildId, loading } = useParentChildren(notify);
  const [data, setData] = useState<{
    rekap: { HADIR: number; SAKIT: number; IZIN: number; ALPA: number; total: number; persentase: number };
    riwayat: any[];
  } | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (!selectedChildId) return;
    setLoadingData(true);
    api
      .ortuAttendance(selectedChildId, period?.semesterId)
      .then(setData)
      .catch((err) => notify(err instanceof Error ? err.message : "Gagal memuat kehadiran anak.", "error"))
      .finally(() => setLoadingData(false));
  }, [selectedChildId, period?.semesterId]);

  return (
    <PageShell eyebrow="AKADEMIK ANAK" title="Kehadiran Anak" desc="Rekap presensi harian dan riwayat ketidakhadiran.">
      <ChildSwitcher childrenList={childrenList} selectedId={selectedChildId} onSelect={setSelectedChildId} />
      {loading || loadingData ? (
        <div className="stack-form">
          <StatCardSkeleton count={4} />
          <CardSkeleton lines={3} />
        </div>
      ) : !data ? (
        <div className="card"><Empty title="Data kehadiran belum tersedia" desc="Pilih anak untuk melihat rekap kehadiran." /></div>
      ) : (
        <>
          <div className="stats-grid">
            <StatCard label="Persentase Hadir" value={`${data.rekap.persentase}%`} detail={`${data.rekap.total} pertemuan`} icon="check" />
            <StatCard label="Sakit" value={data.rekap.SAKIT} detail="Hari tercatat" icon="calendar" tone="blue" />
            <StatCard label="Izin" value={data.rekap.IZIN} detail="Hari tercatat" icon="calendar" tone="purple" />
            <StatCard label="Alpa" value={data.rekap.ALPA} detail="Tanpa keterangan" icon="alert" tone="amber" />
          </div>
          <div className="card padded">
            <h2>Riwayat Kehadiran</h2>
            {data.riwayat.length === 0 ? (
              <Empty title="Belum ada riwayat kehadiran" desc="Belum ada presensi tercatat pada semester ini." />
            ) : (
              <div className="history-list">
                {data.riwayat.map((k) => (
                  <div className="history-row" key={k.id}>
                    <div>
                      <strong>{new Date(k.tanggal).toLocaleDateString("id-ID")}</strong>
                      <span>{k.mapel?.nama || "-"} {k.keterangan ? `· ${k.keterangan}` : ""}</span>
                    </div>
                    <Badge status={k.status.charAt(0) + k.status.slice(1).toLowerCase()} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </PageShell>
  );
}

export function ParentAchievementsView({
  notify,
}: {
  notify: (m: string, type?: "success" | "error") => void;
}) {
  const { childrenList, selectedChildId, setSelectedChildId, loading } = useParentChildren(notify);
  const [items, setItems] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (!selectedChildId) return;
    setLoadingData(true);
    api
      .ortuAchievements(selectedChildId)
      .then(setItems)
      .catch((err) => notify(err instanceof Error ? err.message : "Gagal memuat prestasi anak.", "error"))
      .finally(() => setLoadingData(false));
  }, [selectedChildId]);

  return (
    <PageShell eyebrow="AKADEMIK ANAK" title="Prestasi Anak" desc="Prestasi resmi siswa yang telah diverifikasi oleh sekolah.">
      <ChildSwitcher childrenList={childrenList} selectedId={selectedChildId} onSelect={setSelectedChildId} />
      <div className="card padded">
        {loading || loadingData ? (
          <CardSkeleton lines={3} />
        ) : items.length === 0 ? (
          <Empty title="Belum ada prestasi terverifikasi" desc="Prestasi akan tampil setelah diverifikasi admin." />
        ) : (
          <div className="history-list">
            {items.map((p) => (
              <div className="history-row" key={p.id}>
                <div>
                  <strong>{p.judul}</strong>
                  <span>{p.bidang} · Tingkat {p.tingkat} · {new Date(p.tanggalPerolehan).toLocaleDateString("id-ID")}</span>
                </div>
                <Badge status={p.peringkat || "Terverifikasi"} />
              </div>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}

export function ParentNotesView({
  notify,
}: {
  notify: (m: string, type?: "success" | "error") => void;
}) {
  const { childrenList, selectedChildId, setSelectedChildId, loading } = useParentChildren(notify);
  const [items, setItems] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (!selectedChildId) return;
    setLoadingData(true);
    api
      .ortuNotes(selectedChildId)
      .then(setItems)
      .catch((err) => notify(err instanceof Error ? err.message : "Gagal memuat catatan perkembangan.", "error"))
      .finally(() => setLoadingData(false));
  }, [selectedChildId]);

  return (
    <PageShell eyebrow="AKADEMIK ANAK" title="Catatan Perkembangan" desc="Catatan guru dan wali kelas yang dibagikan kepada orang tua.">
      <ChildSwitcher childrenList={childrenList} selectedId={selectedChildId} onSelect={setSelectedChildId} />
      <div className="card padded">
        {loading || loadingData ? (
          <CardSkeleton lines={3} />
        ) : items.length === 0 ? (
          <Empty title="Belum ada catatan guru" desc="Belum ada catatan perkembangan yang dibagikan untuk orang tua." />
        ) : (
          <div className="history-list">
            {items.map((c) => (
              <div className="history-row" key={c.id}>
                <div>
                  <strong>{c.aspek}</strong>
                  <span>{c.isi}</span>
                </div>
                <small>{new Date(c.tanggal).toLocaleDateString("id-ID")}</small>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}

export function ParentTahfidzView({
  notify,
  period,
}: {
  notify: (m: string, type?: "success" | "error") => void;
  period?: AcademicPeriod;
}) {
  const { childrenList, selectedChildId, setSelectedChildId, loading } = useParentChildren(notify);
  const [progress, setProgress] = useState<ApiTahfidzProgress | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (!selectedChildId) return;
    let active = true;
    setLoadingData(true);
    api
      .ortuTahfidz(selectedChildId, period?.semesterId)
      .then((data) => {
        if (active) setProgress(data);
      })
      .catch((err) => {
        if (active) notify(err instanceof Error ? err.message : "Gagal memuat progres tahfidz anak.", "error");
      })
      .finally(() => {
        if (active) setLoadingData(false);
      });
    return () => {
      active = false;
    };
  }, [selectedChildId, period?.semesterId]);

  const statusToneMap: Record<string, string> = {
    LANCAR: "Lancar",
    PERLU_PERBAIKAN: "Perlu Perbaikan",
    ULANG: "Ulang",
  };

  return (
    <PageShell eyebrow="TAHFIDZ" title="Tahfidz Anak" desc="Capaian hafalan Al-Qur'an, peta 30 juz, dan riwayat setoran anak.">
      <ChildSwitcher childrenList={childrenList} selectedId={selectedChildId} onSelect={setSelectedChildId} />
      {loading || loadingData ? (
        <div className="stack-form">
          <StatCardSkeleton count={4} />
          <CardSkeleton lines={4} />
        </div>
      ) : !progress ? (
        <div className="card">
          <Empty title="Belum ada data tahfidz" desc="Progres ayat dan riwayat setoran akan tampil setelah setoran dicatat oleh muhafiz." />
        </div>
      ) : (
        <div className="stack-form">
          <div className="stats-grid">
            <StatCard label="Total Ayat Hafal" value={progress.totalAyat} detail={`${progress.persentaseTotal}% dari ${progress.totalAyatQuran} ayat`} icon="book" />
            <StatCard label="Juz Tuntas" value={progress.juzTuntas} detail="Dari 30 juz Al-Qur'an" icon="award" tone="blue" />
            <StatCard label="Surah Tuntas" value={progress.surahTuntas} detail="Dari 114 surah" icon="check" tone="amber" />
            <StatCard
              label="Streak Setoran"
              value={`${progress.streakHari} hari`}
              detail={progress.terakhirSetor ? `Terakhir ${new Date(progress.terakhirSetor).toLocaleDateString("id-ID")}` : "Belum pernah setor"}
              icon="calendar"
              tone="purple"
            />
          </div>

          {progress.target && (
            <section className="card padded">
              <div className="target-bar-box">
                <div className="target-bar-head">
                  <strong>Target Semester: {progress.totalAyat} / {progress.target.targetAyat} ayat</strong>
                  <span>{progress.target.persentaseTarget}%</span>
                </div>
                <div className="target-track">
                  <div className="target-fill" style={{ width: `${Math.min(100, progress.target.persentaseTarget)}%` }} />
                </div>
              </div>
            </section>
          )}

          <section className="card padded">
            <div className="card-head">
              <div>
                <h2>Peta Hafalan 30 Juz</h2>
                <p>Persentase ayat yang telah dihafalkan di masing-masing juz</p>
              </div>
            </div>
            <Peta30Juz perJuz={progress.perJuz} />
          </section>

          <section className="card padded">
            <div className="card-head">
              <div>
                <h2>Setoran Terakhir</h2>
                <p>Riwayat setoran ziyadah dan muraja'ah anak</p>
              </div>
            </div>
            {!progress.riwayatTerakhir.length ? (
              <Empty title="Belum ada setoran" desc="Belum ada setoran tahfidz yang tercatat." />
            ) : (
              <div className="history-list">
                {progress.riwayatTerakhir.map((item) => (
                  <div className="history-row" key={item.id}>
                    <div>
                      <strong>
                        {item.jenis} · {item.surahMulaiNama || item.surahMulai?.nama || item.surahMulaiId} : {item.ayatMulai} –{" "}
                        {item.surahSelesaiNama || item.surahSelesai?.nama || item.surahSelesaiId} : {item.ayatSelesai}
                      </strong>
                      <span>
                        {new Date(item.tanggal).toLocaleDateString("id-ID")} · {item.jumlahAyat} ayat · Nilai {item.nilaiAkhir}
                        {item.catatan ? ` · "${item.catatan}"` : ""}
                      </span>
                    </div>
                    <Badge status={statusToneMap[item.status] || item.status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </PageShell>
  );
}

export function ParentRaporView({
  notify,
  period,
}: {
  notify: (m: string, type?: "success" | "error") => void;
  period?: AcademicPeriod;
}) {
  const { childrenList, selectedChildId, setSelectedChildId, selectedChild, loading } = useParentChildren(notify);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    if (!selectedChildId || !period?.semesterId) {
      notify("Pilih anak dan semester aktif terlebih dahulu.", "error");
      return;
    }
    setDownloading(true);
    try {
      await api.ortuDownloadRaporPdf(selectedChildId, period.semesterId);
      notify("Rapor PDF berhasil diunduh.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal mengunduh rapor.", "error");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <PageShell eyebrow="RAPOR RESMI" title="Rapor Anak" desc="Unduh rapor semester resmi jika sudah diterbitkan oleh wali kelas.">
      <ChildSwitcher childrenList={childrenList} selectedId={selectedChildId} onSelect={setSelectedChildId} />
      <div className="card padded">
        {loading ? (
          <div className="empty-small">Memuat data anak...</div>
        ) : !selectedChild ? (
          <Empty title="Data anak tidak tersedia" desc="Hubungi administrator sekolah." />
        ) : (
          <div className="stack-form">
            <p>
              Siswa: <strong>{selectedChild.nama}</strong> ({selectedChild.nis}) · Semester: <strong>{period?.fullLabel || "Aktif"}</strong>
            </p>
            <Button icon="download" onClick={handleDownload} disabled={downloading || !period?.semesterId}>
              {downloading ? "Mengunduh Rapor..." : "Unduh Rapor PDF"}
            </Button>
          </div>
        )}
      </div>
    </PageShell>
  );
}

export function NotificationsView({
  notify,
}: {
  notify: (m: string, type?: "success" | "error") => void;
}) {
  const [items, setItems] = useState<ApiNotification[]>([]);
  const [prefs, setPrefs] = useState<ApiNotificationPref[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [notifRes, prefRes] = await Promise.all([
        api.notifications(),
        api.notificationPreferences?.().catch(() => []) ?? Promise.resolve([]),
      ]);
      setItems(notifRes.items || []);
      setPrefs(prefRes || []);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal memuat notifikasi.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const togglePref = async (jenis: string) => {
    const next = prefs.map((p) => (p.jenis === jenis ? { ...p, aktif: !p.aktif } : p));
    setPrefs(next);
    setSavingPrefs(true);
    try {
      await api.updateNotificationPreferences(next.map((p) => ({ jenis: p.jenis, aktif: p.aktif })));
      notify("Preferensi notifikasi disimpan.", "success");
    } catch (err) {
      setPrefs(prefs);
      notify(err instanceof Error ? err.message : "Gagal menyimpan preferensi.", "error");
    } finally {
      setSavingPrefs(false);
    }
  };

  const markOne = async (id: string) => {
    try {
      await api.markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, dibacaAt: new Date().toISOString() } : n)));
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal menandai notifikasi.", "error");
    }
  };

  const markAll = async () => {
    try {
      await api.markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, dibacaAt: n.dibacaAt || new Date().toISOString() })));
      notify("Semua notifikasi ditandai sudah dibaca.");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal memperbarui notifikasi.", "error");
    }
  };

  return (
    <PageShell
      eyebrow="INFORMASI"
      title="Notifikasi"
      desc="Pemberitahuan akademik, tahfidz, dan pengaturan preferensi notifikasi."
      action={items.some((n) => !n.dibacaAt) ? <Button variant="secondary" icon="check" onClick={markAll}>Tandai Semua Dibaca</Button> : undefined}
    >
      <div className="stack-form">
        <div className="card padded">
          {loading ? (
            <CardSkeleton lines={3} />
          ) : items.length === 0 ? (
            <Empty title="Belum ada notifikasi" desc="Pemberitahuan baru akan muncul di halaman ini." />
          ) : (
            <div className="history-list">
              {items.map((n) => (
                <div className="history-row" key={n.id}>
                  <div>
                    <strong>{n.judul}</strong>
                    <span>{n.isi}</span>
                  </div>
                  {n.dibacaAt ? (
                    <Badge status="Dibaca" />
                  ) : (
                    <Button variant="secondary" onClick={() => markOne(n.id)}>Tandai Dibaca</Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {prefs.length > 0 && (
          <section className="card padded stack-form">
            <div className="card-head">
              <div>
                <h2>Preferensi Notifikasi</h2>
                <p>Pilih jenis pemberitahuan yang ingin Anda terima di portal</p>
              </div>
            </div>
            <div className="anggota-checklist">
              {prefs.map((p) => (
                <label key={p.jenis} className="check-chip">
                  <input
                    type="checkbox"
                    checked={p.aktif}
                    disabled={savingPrefs}
                    onChange={() => void togglePref(p.jenis)}
                  />
                  <span>{p.label}</span>
                </label>
              ))}
            </div>
          </section>
        )}
      </div>
    </PageShell>
  );
}

export function ForceChangePasswordCard({
  onChanged,
  logout,
  notify,
}: {
  onChanged: () => void;
  logout: () => void;
  notify: (m: string, type?: "success" | "error") => void;
}) {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.changePassword(oldPassword, newPassword);
      notify("Password berhasil diperbarui.");
      onChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : "Gagal mengganti password.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <div className="card padded" style={{ maxWidth: 480, margin: "40px auto" }}>
        <span className="eyebrow">KEAMANAN AKUN</span>
        <h2>Wajib Ganti Password</h2>
        <p className="muted">Demi keamanan akun Anda, harap ganti password sementara sebelum mengakses portal.</p>
        <form onSubmit={submit} className="stack-form">
          <Field label="Password Sementara / Lama">
            <input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} required />
          </Field>
          <Field label="Password Baru (minimal 8 karakter, huruf & angka)">
            <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
          </Field>
          <div className="report-actions">
            <Button variant="ghost" onClick={logout}>Keluar</Button>
            <Button type="submit" icon="check" disabled={saving}>Simpan Password Baru</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
