import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NotificationsView } from "../../src/views/ortu/ParentPortalViews";
import { api } from "../../src/api";

vi.mock("../../src/api", () => ({
  api: {
    notifications: vi.fn(),
    notificationPreferences: vi.fn(),
    updateNotificationPreferences: vi.fn(),
    markNotificationRead: vi.fn(),
    markAllNotificationsRead: vi.fn(),
  },
}));

describe("Fase 4 — Preferensi & Notifikasi Portal Orang Tua FE", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("NotificationsView memuat notifikasi dan menyimpan perubahan preferensi notifikasi", async () => {
    const user = userEvent.setup();
    const notify = vi.fn();

    vi.mocked(api.notifications).mockResolvedValue({
      items: [
        {
          id: "n-1",
          userId: "u-1",
          jenis: "TAHFIDZ_SETORAN",
          judul: "Setoran Tahfidz Baru",
          isi: "Aulia menyetor Surah An-Naba ayat 1-10",
          createdAt: "2026-12-08T00:00:00.000Z",
        },
      ],
      unreadCount: 1,
    });
    vi.mocked(api.notificationPreferences).mockResolvedValue([
      { jenis: "ALPA", label: "Ketidakhadiran (Alpa)", aktif: true },
      { jenis: "TAHFIDZ_SETORAN", label: "Setoran Tahfidz Baru", aktif: true },
    ]);
    vi.mocked(api.updateNotificationPreferences).mockResolvedValue([]);

    render(<NotificationsView notify={notify} />);

    await waitFor(() => expect(screen.getByText("Preferensi Notifikasi")).toBeInTheDocument());
    expect(screen.getByText("Aulia menyetor Surah An-Naba ayat 1-10")).toBeInTheDocument();

    const checkbox = screen.getByLabelText("Ketidakhadiran (Alpa)") as HTMLInputElement;
    expect(checkbox.checked).toBe(true);

    await user.click(checkbox);

    await waitFor(() => expect(api.updateNotificationPreferences).toHaveBeenCalledTimes(1));
    expect(api.updateNotificationPreferences).toHaveBeenCalledWith([
      { jenis: "ALPA", aktif: false },
      { jenis: "TAHFIDZ_SETORAN", aktif: true },
    ]);
    expect(notify).toHaveBeenCalledWith("Preferensi notifikasi disimpan.", "success");
  });
});
