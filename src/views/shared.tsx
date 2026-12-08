import React, { useEffect, useId } from "react";
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  Download,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  HelpCircle,
  LayoutGrid,
  Link2,
  Loader2,
  LogOut,
  Menu,
  Moon,
  PenLine,
  Plus,
  School,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  TrendingUp,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

const ICON_MAP: Record<string, LucideIcon> = {
  grid: LayoutGrid,
  users: Users,
  teacher: GraduationCap,
  class: School,
  book: BookOpen,
  link: Link2,
  award: Award,
  chart: TrendingUp,
  file: FileText,
  shield: ShieldCheck,
  help: HelpCircle,
  edit: PenLine,
  calendar: CalendarDays,
  search: Search,
  plus: Plus,
  arrow: ChevronRight,
  menu: Menu,
  bell: Bell,
  eye: Eye,
  "eye-off": EyeOff,
  logout: LogOut,
  check: Check,
  alert: AlertTriangle,
  download: Download,
  sun: Sun,
  moon: Moon,
  x: X,
  "chevron-down": ChevronDown,
  loader: Loader2,
  sparkles: Sparkles,
  clock: Clock,
};

export function Icon({
  name,
  size = 18,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const IconComponent = ICON_MAP[name] ?? LayoutGrid;
  return (
    <IconComponent
      className={className ? `icon ${className}` : "icon"}
      size={size}
      strokeWidth={1.85}
      aria-hidden="true"
    />
  );
}

export function Button({
  children,
  variant = "primary",
  icon,
  onClick,
  type = "button",
  disabled = false,
  loading = false,
  className,
}: {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  icon?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
  loading?: boolean;
  className?: string;
}) {
  const isDisabled = disabled || loading;
  return (
    <button
      type={type}
      className={className ? `btn btn-${variant} ${className}` : `btn btn-${variant}`}
      onClick={onClick}
      disabled={isDisabled}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <Icon name="loader" size={16} className="spin" />
      ) : (
        icon && <Icon name={icon} size={17} />
      )}
      <span>{children}</span>
    </button>
  );
}

export type BadgeTone = "success" | "danger" | "warning" | "neutral";

export const STATUS_TONE: Record<string, BadgeTone> = {
  Terverifikasi: "success",
  Aktif: "success",
  Hadir: "success",
  Tuntas: "success",
  "Perkembangan Baik": "success",
  Lancar: "success",
  "Perlu Revisi": "danger",
  Ulang: "danger",
  Alpa: "danger",
  "Tidak Tuntas": "danger",
  "Kehadiran Rendah": "danger",
  Kritis: "danger",
  "Menunggu Verifikasi": "warning",
  "Perlu Perbaikan": "warning",
  Izin: "warning",
  Sakit: "warning",
  "Nilai Menurun": "warning",
  "Perlu Perhatian": "warning",
  Stabil: "neutral",
  Dibaca: "neutral",
  Admin: "neutral",
  Administrator: "neutral",
  Guru: "neutral",
  "Kepala Sekolah": "neutral",
};

export function Badge({ status }: { status: string }) {
  const kind: BadgeTone = STATUS_TONE[status] ?? "neutral";
  return (
    <span className={`badge badge-${kind}`}>
      <span className="badge-dot" aria-hidden="true" />
      {status}
    </span>
  );
}

export function Field({
  label,
  children,
  error,
  hint,
  errorId,
  hintId,
}: {
  label: string;
  children: React.ReactNode;
  error?: string;
  hint?: string;
  errorId?: string;
  hintId?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {hint && <small id={hintId}>{hint}</small>}
      {error && (
        <small id={errorId} className="field-error" role="alert">
          {error}
        </small>
      )}
    </label>
  );
}

export function Modal({
  title,
  children,
  onClose,
  footer,
}: {
  title: string;
  children: React.ReactNode;
  onClose: () => void;
  footer?: React.ReactNode;
}) {
  const titleId = useId();
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <div>
            <span className="eyebrow">SIMPATIK</span>
            <h2 id={titleId}>{title}</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            aria-label="Tutup dialog"
            onClick={onClose}
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Empty({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon name="search" />
      </div>
      <h3>{title}</h3>
      <p>{desc}</p>
    </div>
  );
}

export function PageShell({
  eyebrow,
  title,
  desc,
  action,
  children,
}: {
  eyebrow: string;
  title: string;
  desc: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="page">
      <div className="page-title">
        <div>
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{desc}</p>
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}

export function Skeleton({
  width = "100%",
  height = 16,
  radius = 8,
  className,
}: {
  width?: number | string;
  height?: number | string;
  radius?: number | string;
  className?: string;
}) {
  return (
    <span
      className={className ? `skeleton ${className}` : "skeleton"}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  );
}

export function StatCardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="stats-grid" aria-busy="true" aria-label="Memuat ringkasan">
      {Array.from({ length: count }, (_, idx) => (
        <div className="stat-card stat-card-skeleton" key={idx}>
          <Skeleton width={38} height={38} radius={10} className="stat-icon" />
          <Skeleton width="62%" height={12} radius={6} />
          <Skeleton width="46%" height={24} radius={6} />
          <Skeleton width="80%" height={11} radius={6} className="stat-detail-skel" />
        </div>
      ))}
    </div>
  );
}

export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="card padded stack-form" aria-busy="true" aria-label="Memuat konten">
      <div className="card-head">
        <div style={{ flex: 1, display: "grid", gap: 6 }}>
          <Skeleton width="35%" height={15} radius={6} />
          <Skeleton width="55%" height={12} radius={6} />
        </div>
      </div>
      {Array.from({ length: lines }, (_, idx) => (
        <Skeleton
          key={idx}
          width={idx === lines - 1 ? "72%" : "100%"}
          height={42}
          radius={10}
        />
      ))}
    </div>
  );
}

export const DEFAULT_PAGE_SIZE = 20;

function getPageNumbers(currentPage: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const left = Math.max(2, currentPage - 1);
  const right = Math.min(totalPages - 1, currentPage + 1);
  if (left > 2) pages.push("ellipsis");
  for (let p = left; p <= right; p++) pages.push(p);
  if (right < totalPages - 1) pages.push("ellipsis");
  pages.push(totalPages);
  return pages;
}

export function Pagination({
  totalItems,
  currentPage,
  pageSize = DEFAULT_PAGE_SIZE,
  onPageChange,
  itemLabel = "data",
}: {
  totalItems: number;
  currentPage: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}) {
  if (totalItems <= 0) return null;

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const start = (safePage - 1) * pageSize + 1;
  const end = Math.min(totalItems, safePage * pageSize);
  const pageNumbers = getPageNumbers(safePage, totalPages);

  return (
    <div className="pagination">
      <span>
        Menampilkan {start}–{end} dari {totalItems} {itemLabel}
      </span>
      {totalPages > 1 && (
        <div role="navigation" aria-label="Paginasi data">
          <button
            type="button"
            aria-label="Halaman sebelumnya"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            ‹
          </button>
          {pageNumbers.map((item, idx) =>
            item === "ellipsis" ? (
              <span key={`e-${idx}`} className="pagination-ellipsis" aria-hidden="true">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                className={item === safePage ? "active" : ""}
                aria-current={item === safePage ? "page" : undefined}
                onClick={() => onPageChange(item)}
              >
                {item}
              </button>
            )
          )}
          <button
            type="button"
            aria-label="Halaman berikutnya"
            disabled={safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}
