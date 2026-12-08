import { useEffect, useMemo, useState } from "react";
import { api, type ApiClass, type ApiMonitoringIndicator } from "../../api";
import type { Student } from "../../models/app";
import { getAvailableAcademicPeriods, getCurrentAcademicPeriod, type AcademicPeriod } from "../../utils/period";
import { Badge, DEFAULT_PAGE_SIZE, Empty, Icon, Modal, PageShell, Pagination } from "../shared";
import { MiniChart } from "../dashboard/DashboardView";

export function MonitoringPage({
  students,
  period,
  periodOptions,
}: {
  students: Student[];
  period?: AcademicPeriod;
  periodOptions?: AcademicPeriod[];
}) {
  const activePeriod = period ?? getCurrentAcademicPeriod();
  const availablePeriods = periodOptions ?? getAvailableAcademicPeriods();

  const [classes, setClasses] = useState<ApiClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [selectedPeriod, setSelectedPeriod] = useState(activePeriod.fullLabel);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [indicators, setIndicators] = useState<ApiMonitoringIndicator[]>([]);
  const [drops, setDrops] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [detailTarget, setDetailTarget] = useState<{
    id: string;
    name: string;
    nis: string;
    className: string;
    rataRata: number;
    kehadiran: number;
    penurunan: number;
    status: string;
  } | null>(null);
  const [detailTab, setDetailTab] = useState<"Ringkasan" | "Nilai" | "Kehadiran" | "Prestasi">("Ringkasan");
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<{ nilai: any[]; kehadiran: any[]; prestasi: any[] } | null>(null);

  useEffect(() => {
    setSelectedPeriod(activePeriod.fullLabel);
  }, [activePeriod.fullLabel]);

  useEffect(() => {
    api.classes().then(setClasses).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    const selectedOption = availablePeriods.find((p) => p.fullLabel === selectedPeriod);
    Promise.all([
      api.monitoringIndicators({
        kelasId: selectedClassId || undefined,
        semesterId: selectedOption?.semesterId,
      }),
      api.monitoringDrops(selectedPeriod, selectedOption?.semesterId),
    ])
      .then(([indList, dropList]) => {
        if (!active) return;
        setIndicators(indList);
        const dropMap: Record<string, number> = {};
        for (const d of dropList) {
          dropMap[d.siswaId] = d.penurunan;
        }
        setDrops(dropMap);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat data monitoring siswa.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedClassId, selectedPeriod]);

  const studentById = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const rows = useMemo(() => {
    const base = indicators.map((ind) => {
      const meta = studentById.get(ind.siswaId);
      const dropVal = drops[ind.siswaId] || 0;
      const badgeLabel =
        ind.status === "KRITIS"
          ? "Kritis"
          : ind.kehadiran < 75
            ? "Kehadiran Rendah"
            : dropVal > 0 || ind.status === "PERHATIAN"
              ? "Nilai Menurun"
              : "Perkembangan Baik";

      return {
        id: ind.siswaId,
        name: ind.nama,
        nis: meta?.nis || "-",
        className: meta?.className || "-",
        rataRata: ind.rataRata,
        kehadiran: ind.kehadiran,
        penurunan: dropVal,
        status: badgeLabel,
      };
    });

    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return base;
    return base.filter(
      (r) =>
        r.name.toLowerCase().includes(trimmed) ||
        r.nis.toLowerCase().includes(trimmed) ||
        r.className.toLowerCase().includes(trimmed)
    );
  }, [indicators, studentById, drops, query]);

  useEffect(() => {
    setPage(1);
  }, [query, selectedClassId, selectedPeriod]);

  const totalPages = Math.max(1, Math.ceil(rows.length / DEFAULT_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = rows.slice((safePage - 1) * DEFAULT_PAGE_SIZE, safePage * DEFAULT_PAGE_SIZE);

  const openDetail = (row: (typeof rows)[number]) => {
    setDetailTarget(row);
    setDetailTab("Ringkasan");
    setDetailData(null);
    setDetailLoading(true);
    api
      .monitoringStudent(row.id)
      .then(setDetailData)
      .catch(() => setDetailData({ nilai: [], kehadiran: [], prestasi: [] }))
      .finally(() => setDetailLoading(false));
  };

  const detailChartData = useMemo(() => {
    if (!detailData?.nilai?.length) return [];
    return detailData.nilai.slice(-6).map((n: any, idx: number) => ({
      label: n.jenis || `N${idx + 1}`,
      value: Number(n.nilai ?? 0),
    }));
  }, [detailData]);

  return (
    <PageShell
      eyebrow="MONITORING"
      title="Monitoring Siswa"
      desc="Lihat nilai, kehadiran, dan prestasi sebagai indikator yang saling melengkapi."
    >
      {error && (
        <div className="alert error" role="alert">
          <Icon name="alert" />
          <span>{error}</span>
        </div>
      )}

      <div className="card table-card">
        <div className="filterbar">
          <div className="search">
            <Icon name="search" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama atau NIS siswa..."
              aria-label="Cari nama siswa"
            />
          </div>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            aria-label="Filter kelas"
          >
            <option value="">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>{c.nama}</option>
            ))}
          </select>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            aria-label="Filter periode"
          >
            {availablePeriods.map((item) => (
              <option key={item.value} value={item.fullLabel}>{item.fullLabel}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="empty-small">Memuat data monitoring siswa...</div>
        ) : rows.length === 0 ? (
          <Empty title="Belum ada data monitoring" desc="Tidak ada siswa yang sesuai filter pencarian saat ini." />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Siswa</th>
                  <th>Kelas</th>
                  <th>Rata-rata Nilai</th>
                  <th>Kehadiran</th>
                  <th>Penurunan</th>
                  <th>Indikator</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {paginatedRows.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="student-cell">
                        <div className="avatar" aria-hidden="true">{s.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</div>
                        <div>
                          <strong>{s.name}</strong>
                          <small className="cell-sub">{s.nis}</small>
                        </div>
                      </div>
                    </td>
                    <td>{s.className}</td>
                    <td><strong>{s.rataRata}</strong></td>
                    <td><strong className={s.kehadiran < 75 ? "danger-text" : ""}>{s.kehadiran}%</strong></td>
                    <td>
                      {s.penurunan > 0 ? (
                        <span className="danger-text">-{s.penurunan} poin</span>
                      ) : (
                        <span className="positive">Stabil</span>
                      )}
                    </td>
                    <td><Badge status={s.status} /></td>
                    <td>
                      <button type="button" className="text-btn" onClick={() => openDetail(s)}>
                        Detail <Icon name="arrow" size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && rows.length > 0 && (
          <Pagination
            totalItems={rows.length}
            currentPage={safePage}
            onPageChange={setPage}
            itemLabel="siswa"
          />
        )}
      </div>

      <div className="assumption page-note">
        <Icon name="help" />
        <span>Penurunan nilai berarti rata-rata periode berjalan lebih rendah dari periode sebelumnya. Indikator KRITIS jika rata-rata &lt; 60 atau kehadiran &lt; 60%.</span>
      </div>

      {detailTarget && (
        <Modal title="Detail Perkembangan Siswa" onClose={() => setDetailTarget(null)}>
          <div className="student-profile">
            <div className="profile-head">
              <div className="avatar large" aria-hidden="true">{detailTarget.name.split(" ").map((x) => x[0]).slice(0, 2).join("")}</div>
              <div><h3>{detailTarget.name}</h3><p>{detailTarget.nis} · {detailTarget.className}</p></div>
            </div>
            <div className="profile-stats">
              <div><span>Rata-rata nilai</span><strong>{detailTarget.rataRata}</strong><small>{detailTarget.penurunan > 0 ? `-${detailTarget.penurunan} poin` : "Stabil"}</small></div>
              <div><span>Kehadiran</span><strong>{detailTarget.kehadiran}%</strong><small>{detailData ? `${detailData.kehadiran.length} pertemuan` : "Memuat..."}</small></div>
              <div><span>Prestasi</span><strong>{detailData ? detailData.prestasi.length : "–"}</strong><small>Tercatat</small></div>
            </div>

            <div className="tabs mini">
              {(["Ringkasan", "Nilai", "Kehadiran", "Prestasi"] as const).map((tabName) => (
                <button
                  key={tabName}
                  type="button"
                  className={detailTab === tabName ? "active" : ""}
                  onClick={() => setDetailTab(tabName)}
                >
                  {tabName}
                </button>
              ))}
            </div>

            {detailLoading ? (
              <div className="empty-small">Memuat rincian siswa...</div>
            ) : detailTab === "Ringkasan" ? (
              <>
                <div className="profile-chart">
                  <h3>Grafik nilai terbaru</h3>
                  <MiniChart data={detailChartData} />
                </div>
                {(detailTarget.kehadiran < 75 || detailTarget.penurunan > 0 || detailTarget.rataRata < 70) && (
                  <div className="admin-note">
                    <Icon name="alert" />
                    <div>
                      <strong>Alasan perhatian</strong>
                      <p>
                        {detailTarget.kehadiran < 75
                          ? `Kehadiran ${detailTarget.kehadiran}% berada di bawah ambang minimum 75%.`
                          : detailTarget.penurunan > 0
                            ? `Nilai turun ${detailTarget.penurunan} poin dibanding periode sebelumnya.`
                            : `Rata-rata nilai ${detailTarget.rataRata} memerlukan pendampingan belajar.`}
                      </p>
                    </div>
                  </div>
                )}
              </>
            ) : detailTab === "Nilai" ? (
              <div className="history-list">
                {detailData?.nilai?.length ? (
                  detailData.nilai.map((n: any) => (
                    <div className="history-row" key={n.id}>
                      <div><strong>{n.jenis}</strong><span>{n.periode}</span></div>
                      <strong>{Number(n.nilai)}</strong>
                    </div>
                  ))
                ) : (
                  <div className="empty-small">Belum ada nilai tercatat.</div>
                )}
              </div>
            ) : detailTab === "Kehadiran" ? (
              <div className="history-list">
                {detailData?.kehadiran?.length ? (
                  detailData.kehadiran.slice(0, 15).map((k: any) => (
                    <div className="history-row" key={k.id}>
                      <div><strong>{new Date(k.tanggal).toLocaleDateString("id-ID")}</strong><span>{k.keterangan || "-"}</span></div>
                      <Badge status={k.status.charAt(0) + k.status.slice(1).toLowerCase()} />
                    </div>
                  ))
                ) : (
                  <div className="empty-small">Belum ada riwayat kehadiran.</div>
                )}
              </div>
            ) : (
              <div className="history-list">
                {detailData?.prestasi?.length ? (
                  detailData.prestasi.map((p: any) => (
                    <div className="history-row" key={p.id}>
                      <div><strong>{p.judul}</strong><span>{p.bidang} · {p.tingkat}</span></div>
                      <Badge status={p.statusVerifikasi === "DIVERIFIKASI" ? "Terverifikasi" : p.statusVerifikasi === "DITOLAK" ? "Perlu Revisi" : "Menunggu Verifikasi"} />
                    </div>
                  ))
                ) : (
                  <div className="empty-small">Belum ada prestasi tercatat.</div>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}
    </PageShell>
  );
}
