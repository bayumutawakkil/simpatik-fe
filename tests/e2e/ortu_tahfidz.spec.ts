import { test, expect } from "@playwright/test";

const SEM_ID = "30000000-0000-0000-0000-000000000001";
const ANAK_1 = {
  id: "20000000-0000-0000-0000-000000000001",
  nis: "2024001",
  nama: "Aulia Rahma",
  hubungan: "AYAH",
  isPrimary: true,
  kelas: { id: "k-1", nama: "VII-A", tingkat: 7, tahunAjaran: "2026/2027" },
  waliKelas: "Bambang Sudarmanto",
  status: "BAIK",
};
const ANAK_2 = {
  id: "20000000-0000-0000-0000-000000000002",
  nis: "2024002",
  nama: "Fikri Ramadhan",
  hubungan: "AYAH",
  isPrimary: false,
  kelas: { id: "k-1", nama: "VII-A", tingkat: 7, tahunAjaran: "2026/2027" },
  waliKelas: "Bambang Sudarmanto",
  status: "PERHATIAN",
};

test.describe("E2E Portal Orang Tua & Modul Tahfidz", () => {
  test("1. Login ORANG_TUA dua anak, pindah anak, blokir URL admin, dan responsif 360px", async ({ page }) => {
    const ortuUser = {
      id: "u-ortu",
      name: "Bapak Rahmat",
      email: "ortu.aulia@simpatik.test",
      role: "ORANG_TUA",
      mustChangePassword: false,
    };

    await page.route("**/api/**", async (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname;
      const json = (data: unknown) =>
        route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data }) });

      if (path.endsWith("/auth/login")) return json({ accessToken: "jwt-ortu", user: ortuUser });
      if (path.endsWith("/auth/me")) return json(ortuUser);
      if (path.endsWith("/semester")) {
        return json([{ id: SEM_ID, tahunAjaranId: "ta-1", nama: "GANJIL", isAktif: true, tahunAjaran: { nama: "2026/2027" } }]);
      }
      if (path.endsWith("/notifikasi")) return json({ items: [], unreadCount: 0 });
      if (path.endsWith("/ortu/anak")) return json([ANAK_1, ANAK_2]);
      if (path.endsWith(`/ortu/anak/${ANAK_1.id}/ringkasan`)) {
        return json({ rataRataNilai: 88, persentaseKehadiran: 98, jumlahPrestasi: 2, tahfidz: { totalAyat: 40, juzTuntas: 0, persentaseTotal: 0.64 }, raporTerbit: true, catatanTerbaru: [] });
      }
      if (path.endsWith(`/ortu/anak/${ANAK_2.id}/ringkasan`)) {
        return json({ rataRataNilai: 74, persentaseKehadiran: 86, jumlahPrestasi: 0, tahfidz: { totalAyat: 12, juzTuntas: 0, persentaseTotal: 0.19 }, raporTerbit: false, catatanTerbaru: [] });
      }
      return json([]);
    });

    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto("/login");
    await page.getByRole("textbox").first().fill("ortu.aulia@simpatik.test");
    await page.locator('input[type="password"]').fill("OrtuSimpatik2026!");
    await page.getByRole("button", { name: "Masuk ke SIMPATIK" }).click();

    await expect(page).toHaveURL(/\/ortu\/dashboard/);
    await expect(page.getByRole("tab", { name: /Aulia Rahma/i })).toBeVisible();
    await expect(page.getByRole("tab", { name: /Fikri Ramadhan/i })).toBeVisible();

    await page.getByRole("tab", { name: /Fikri Ramadhan/i }).click();
    await expect(page.getByText("12 ayat")).toBeVisible();

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);

    // Orang tua tidak boleh mengakses URL admin
    await page.goto("/master/teachers");
    await expect(page).toHaveURL(/\/ortu\/dashboard/);
  });

  test("2. Guru mencatat setoran tahfidz dan Orang Tua melihat progresnya di /ortu/tahfidz", async ({ page }) => {
    let activeRole: "GURU" | "ORANG_TUA" = "GURU";
    let recordedAyat = 0;
    const riwayat: any[] = [];

    const guruUser = { id: "u-guru", name: "Bambang", email: "bambang@simpatik.test", role: "GURU", mustChangePassword: false };
    const ortuUser = { id: "u-ortu", name: "Bapak Rahmat", email: "ortu.aulia@simpatik.test", role: "ORANG_TUA", mustChangePassword: false };

    await page.route("**/api/**", async (route) => {
      const url = new URL(route.request().url());
      const path = url.pathname;
      const method = route.request().method();
      const json = (data: unknown) =>
        route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ success: true, data }) });

      if (path.endsWith("/auth/login")) {
        return json(activeRole === "GURU" ? { accessToken: "jwt-guru", user: guruUser } : { accessToken: "jwt-ortu", user: ortuUser });
      }
      if (path.endsWith("/auth/me")) return json(activeRole === "GURU" ? guruUser : ortuUser);
      if (path.endsWith("/semester")) {
        return json([{ id: SEM_ID, tahunAjaranId: "ta-1", nama: "GANJIL", isAktif: true, tahunAjaran: { nama: "2026/2027" } }]);
      }
      if (path.endsWith("/siswa")) return json([{ id: ANAK_1.id, nis: ANAK_1.nis, nama: ANAK_1.nama, kelas: ANAK_1.kelas }]);
      if (path.endsWith("/prestasi")) return json([]);
      if (path.endsWith("/notifikasi")) return json({ items: [], unreadCount: 0 });
      if (path.endsWith("/tahfidz/surah")) return json([{ id: 78, nama: "An-Naba", jumlahAyat: 40, juzMulai: 30 }]);
      if (path.endsWith("/tahfidz/halaqah")) return json([]);
      if (path.endsWith("/tahfidz/setoran") && method === "GET") return json(riwayat);
      if (path.endsWith("/tahfidz/setoran") && method === "POST") {
        recordedAyat += 10;
        const created = {
          id: "set-1",
          siswaId: ANAK_1.id,
          guruId: "g-1",
          semesterId: SEM_ID,
          tanggal: "2026-12-08",
          jenis: "ZIYADAH",
          surahMulaiId: 78,
          surahMulaiNama: "An-Naba",
          ayatMulai: 1,
          surahSelesaiId: 78,
          surahSelesaiNama: "An-Naba",
          ayatSelesai: 10,
          jumlahAyat: 10,
          nilaiTajwid: 85,
          nilaiMakhraj: 85,
          nilaiKelancaran: 88,
          nilaiAkhir: 86.2,
          status: "LANCAR",
        };
        riwayat.unshift(created);
        return json(created);
      }
      if (path.endsWith("/tahfidz/peringatan")) return json([]);
      if (path.endsWith("/kelas")) return json([ANAK_1.kelas]);
      if (path.endsWith("/tahfidz/target")) return json([]);
      if (path.includes("/tahfidz/progres/")) return json([]);
      if (path.endsWith("/ortu/anak")) return json([ANAK_1]);
      if (path.endsWith(`/ortu/anak/${ANAK_1.id}/tahfidz`)) {
        return json({
          totalAyat: recordedAyat,
          totalAyatQuran: 6236,
          persentaseTotal: 0.16,
          surahTuntas: 0,
          juzTuntas: 0,
          terakhirSetor: "2026-12-08",
          streakHari: 1,
          perJuz: Array.from({ length: 30 }, (_, idx) => ({
            juz: idx + 1,
            totalAyat: idx === 29 ? 564 : 200,
            ayatHafal: idx === 29 ? recordedAyat : 0,
            persentase: idx === 29 ? 1.77 : 0,
            status: idx === 29 && recordedAyat > 0 ? "SEBAGIAN" : "BELUM",
          })),
          riwayatTerakhir: riwayat,
        });
      }
      return json([]);
    });

    await page.goto("/login");
    await page.getByRole("textbox").first().fill("bambang@simpatik.test");
    await page.locator('input[type="password"]').fill("GuruSimpatik2026!");
    await page.getByRole("button", { name: "Masuk ke SIMPATIK" }).click();

    await page.goto("/tahfidz");
    await expect(page.getByRole("heading", { name: /Tahfidz Al-Qur'an/i })).toBeVisible();
    await page.getByRole("button", { name: /Simpan Setoran/i }).click();
    await expect(page.getByText(/berhasil dicatat/i)).toBeVisible();

    // Pindah sesi ke Orang Tua dan lihat hasilnya
    activeRole = "ORANG_TUA";
    await page.evaluate(() => {
      localStorage.setItem("token", "jwt-ortu");
    });
    await page.goto("/ortu/tahfidz");
    await expect(page.getByLabel("Peta hafalan 30 Juz")).toBeVisible();
    await expect(page.getByText(/An-Naba : 1/)).toBeVisible();
  });
});
