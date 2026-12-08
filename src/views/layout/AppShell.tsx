import { useEffect, useRef, useState, type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { api, type ApiNotification } from "../../api";
import { getPageLabel, pageToPath, rolePages, type Page, type Role } from "../../models/app";
import { getAvailableAcademicPeriods, getCurrentAcademicPeriod, type AcademicPeriod } from "../../utils/period";
import { getRoleLabel, getUserDisplayName, getUserInitials, readStoredUser, type SessionUser } from "../../utils/user";
import { Icon } from "../shared";

type MenuItem = { page: Page; icon: string; group?: string };

const adminMenu: MenuItem[] = [
  { page: "dashboard", icon: "grid" },
  { page: "students", icon: "users", group: "DATA MASTER" },
  { page: "teachers", icon: "teacher" },
  { page: "classes", icon: "class" },
  { page: "subjects", icon: "book" },
  { page: "assignments", icon: "link" },
  { page: "academicYears", icon: "calendar" },
  { page: "parents", icon: "users" },
  { page: "achievements", icon: "award", group: "AKADEMIK" },
  { page: "tahfidz", icon: "book" },
  { page: "monitoring", icon: "chart" },
  { page: "reports", icon: "file" },
  { page: "security", icon: "shield", group: "PENGATURAN" },
  { page: "help", icon: "help" },
];

const guruMenu: MenuItem[] = [
  { page: "dashboard", icon: "grid" },
  { page: "students", icon: "users" },
  { page: "grades", icon: "edit", group: "AKADEMIK" },
  { page: "attendance", icon: "calendar" },
  { page: "achievements", icon: "award" },
  { page: "tahfidz", icon: "book" },
  { page: "monitoring", icon: "chart" },
  { page: "reports", icon: "file" },
  { page: "security", icon: "shield", group: "PENGATURAN" },
  { page: "help", icon: "help" },
];

const kepsekMenu: MenuItem[] = [
  { page: "dashboard", icon: "grid" },
  { page: "grades", icon: "chart", group: "MONITORING AKADEMIK" },
  { page: "monitoring", icon: "chart" },
  { page: "achievements", icon: "award" },
  { page: "tahfidz", icon: "book" },
  { page: "reports", icon: "file" },
  { page: "security", icon: "shield", group: "PENGATURAN" },
  { page: "help", icon: "help" },
];

const ortuMenu: MenuItem[] = [
  { page: "dashboard-ortu", icon: "grid" },
  { page: "nilai-anak", icon: "book", group: "AKADEMIK ANAK" },
  { page: "kehadiran-anak", icon: "calendar" },
  { page: "prestasi-anak", icon: "award" },
  { page: "catatan-anak", icon: "edit" },
  { page: "tahfidz-anak", icon: "book" },
  { page: "rapor-anak", icon: "file" },
  { page: "notifikasi", icon: "bell", group: "INFORMASI" },
];

const ortuBottomNav: { page: Page; label: string; icon: string }[] = [
  { page: "dashboard-ortu", label: "Beranda", icon: "grid" },
  { page: "nilai-anak", label: "Nilai", icon: "book" },
  { page: "tahfidz-anak", label: "Tahfidz", icon: "sparkles" },
  { page: "kehadiran-anak", label: "Hadir", icon: "calendar" },
  { page: "rapor-anak", label: "Rapor", icon: "file" },
];

function readSavedTheme(): "light" | "dark" {
  try {
    const saved = localStorage.getItem("simpatik_theme");
    return saved === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function AppShell({
  role,
  user,
  page,
  go: _go,
  period,
  periodOptions,
  onPeriodChange,
  children,
}: {
  role: Role;
  user?: SessionUser | null;
  page: Page;
  go?: (page: Page) => void;
  period?: AcademicPeriod;
  periodOptions?: AcademicPeriod[];
  onPeriodChange?: (period: AcademicPeriod) => void;
  children: ReactNode;
}) {
  const [sidebar, setSidebar] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(readSavedTheme);
  const notifRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const resolvedUser = user ?? readStoredUser();
  const displayName = getUserDisplayName(resolvedUser, role);
  const roleLabel = getRoleLabel(role);
  const initials = getUserInitials(displayName);

  const activePeriod = period ?? getCurrentAcademicPeriod();
  const availablePeriods = periodOptions ?? getAvailableAcademicPeriods();

  const [notifications, setNotifications] = useState<ApiNotification[]>([]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem("simpatik_theme", theme);
    } catch {
      // Abaikan jika penyimpanan browser tidak tersedia
    }
  }, [theme]);

  useEffect(() => {
    if (typeof api.notifications !== "function") return;
    api
      .notifications()
      .then((res) => setNotifications(res.items || []))
      .catch(() => {});
  }, [role]);

  useEffect(() => {
    if (!notifOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setNotifOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [notifOpen]);

  const menu = role === "admin" ? adminMenu : role === "kepsek" ? kepsekMenu : role === "ortu" ? ortuMenu : guruMenu;
  const unreadNotifications = notifications.filter((n) => !n.dibacaAt);
  const title = getPageLabel(page, role);
  let lastGroup = "";

  const handlePeriodChange = (value: string) => {
    const next = availablePeriods.find((item) => item.value === value);
    if (next) onPeriodChange?.(next);
  };

  return (
    <div className={`app-shell ${role === "ortu" ? "has-bottom-nav" : ""}`}>
      <aside className={`sidebar ${sidebar ? "open" : ""}`} aria-label="Navigasi utama">
        <div className="sidebar-brand">
          <img className="brand-logo" src="/sdit.png" alt="Yayasan Ishlahul Ummah" />
          <div>
            <strong>SIMPATIK</strong>
            <span>Yayasan Ishlahul Ummah</span>
          </div>
          <button
            type="button"
            className="sidebar-close"
            aria-label="Tutup menu"
            onClick={() => setSidebar(false)}
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="role-card">
          <div className="role-icon">
            <Icon name={role === "guru" ? "teacher" : "shield"} />
          </div>
          <div>
            <span>{displayName !== roleLabel ? `Masuk sebagai · ${roleLabel}` : "Masuk sebagai"}</span>
            <strong>{displayName}</strong>
          </div>
        </div>
        <div className="sidebar-period">
          <label htmlFor="mobile-period-select">Tahun Ajaran / Semester</label>
          <select
            id="mobile-period-select"
            value={activePeriod.value}
            onChange={(event) => handlePeriodChange(event.target.value)}
          >
            {availablePeriods.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
        <nav aria-label="Menu">
          {menu.map((item) => {
            const label = getPageLabel(item.page, role);
            const groupLabel = item.group && item.group !== lastGroup ? item.group : "";
            if (item.group) lastGroup = item.group;
            return (
              <div key={item.page}>
                {groupLabel && <div className="nav-group">{groupLabel}</div>}
                <NavLink
                  to={pageToPath[item.page]}
                  className={({ isActive }) => (isActive ? "active" : "")}
                  onClick={() => setSidebar(false)}
                >
                  <Icon name={item.icon} />
                  <span>{label}</span>
                  {page === item.page && <i aria-hidden="true" />}
                </NavLink>
              </div>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <div className="foundation-mark">YIU</div>
          <div>
            <strong>Yayasan Ishlahul Ummah</strong>
            <span>Kota Sawahlunto</span>
          </div>
        </div>
      </aside>

      {sidebar && <div className="mobile-overlay" onClick={() => setSidebar(false)} />}

      <div className="main-shell">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="menu-button"
              aria-label="Buka menu"
              aria-expanded={sidebar}
              onClick={() => setSidebar(true)}
            >
              <Icon name="menu" />
            </button>
            <div className="breadcrumb">
              <span>SIMPATIK</span>
              <Icon name="arrow" size={13} />
              <strong>{title}</strong>
            </div>
          </div>
          <div className="topbar-right">
            <div className="period">
              <label htmlFor="period-select">Tahun Ajaran / Semester</label>
              <select
                id="period-select"
                value={activePeriod.value}
                onChange={(event) => handlePeriodChange(event.target.value)}
              >
                {availablePeriods.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="notification theme-toggle"
              aria-label={theme === "dark" ? "Ubah ke mode terang" : "Ubah ke mode gelap"}
              title={theme === "dark" ? "Mode Terang" : "Mode Gelap"}
              onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={17} />
            </button>
            <div className="notification-wrap" ref={notifRef}>
              <button
                type="button"
                className="notification"
                aria-label="Notifikasi"
                aria-expanded={notifOpen}
                aria-haspopup="true"
                onClick={() => setNotifOpen((prev) => !prev)}
              >
                <Icon name="bell" />
                {unreadNotifications.length > 0 && <i aria-hidden="true" />}
              </button>
              {notifOpen && (
                <div className="notification-popover" role="region" aria-label="Daftar notifikasi">
                  <div className="notification-popover-head">
                    <span>Notifikasi</span>
                    {unreadNotifications.length > 0 && (
                      <span className="notif-count-pill">{unreadNotifications.length} belum dibaca</span>
                    )}
                  </div>
                  {notifications.length > 0 ? (
                    <>
                      <div className="notification-list">
                        {notifications.slice(0, 5).map((item) => (
                          <div
                            key={item.id}
                            className={`notification-item ${item.dibacaAt ? "" : "unread"}`}
                          >
                            <span className="notification-unread-dot" aria-hidden="true" />
                            <div className="notification-item-body">
                              <strong>{item.judul}</strong>
                              {item.isi && <p>{item.isi}</p>}
                              {item.createdAt && (
                                <small>
                                  {new Date(item.createdAt).toLocaleDateString("id-ID", {
                                    day: "numeric",
                                    month: "short",
                                  })}
                                </small>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                      {role === "ortu" && (
                        <div className="notification-popover-foot">
                          <button
                            type="button"
                            className="text-btn"
                            onClick={() => {
                              setNotifOpen(false);
                              navigate(pageToPath.notifikasi);
                            }}
                          >
                            Lihat semua notifikasi <Icon name="arrow" size={14} />
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="notification-popover-empty">Belum ada notifikasi</div>
                  )}
                </div>
              )}
            </div>
            <button
              className="user-menu"
              type="button"
              aria-label="Buka pengaturan akun"
              title="Buka pengaturan akun"
              onClick={() => navigate(role === "ortu" ? pageToPath[rolePages.ortu[0]] : pageToPath.security)}
            >
              <div className="avatar" aria-hidden="true">
                {initials}
              </div>
              <div>
                <strong>{displayName}</strong>
                <span>{roleLabel}</span>
              </div>
              <span className="user-chevron" aria-hidden="true">
                <Icon name="chevron-down" size={15} />
              </span>
            </button>
          </div>
        </header>
        <main className="content">{children}</main>
        {role === "ortu" && (
          <nav className="mobile-bottom-nav" aria-label="Navigasi cepat mobile">
            {ortuBottomNav.map((item) => (
              <NavLink
                key={item.page}
                to={pageToPath[item.page]}
                className={({ isActive }) => (isActive ? "active" : "")}
              >
                <Icon name={item.icon} size={18} />
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}
