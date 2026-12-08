import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { Toaster, toast } from "sonner";
import {
  canAccessPage,
  pageToPath,
  rolePages,
  type Achievement,
  type Page,
  type Role,
  type Student,
} from "../models/app";
import type { AcademicPeriod } from "../utils/period";
import type { SessionUser } from "../utils/user";
import { ProtectedRoute } from "../components/ProtectedRoute";
import { AppShell } from "./layout/AppShell";
import { Login } from "./auth/LoginView";
import { Dashboard } from "./dashboard/DashboardView";
import { StudentsPage } from "./students/StudentsView";
import { MasterPage } from "./master/MasterView";
import { AcademicYearView } from "./master/AcademicYearView";
import { ParentsView } from "./master/ParentsView";
import { AttendancePage, GradesPage } from "./academic/AcademicViews";
import { AchievementsPage } from "./achievements/AchievementsView";
import { TahfidzView } from "./tahfidz/TahfidzView";
import { MonitoringPage } from "./monitoring/MonitoringView";
import { ReportsPage } from "./reports/ReportsView";
import { SecurityPage } from "./settings/SecurityView";
import { HelpPage } from "./help/HelpView";
import {
  ForceChangePasswordCard,
  NotificationsView,
  ParentAchievementsView,
  ParentAttendanceView,
  ParentDashboardView,
  ParentGradesView,
  ParentNotesView,
  ParentRaporView,
  ParentTahfidzView,
} from "./ortu/ParentPortalViews";

export function AppView({
  role,
  user,
  isChecking,
  page,
  period,
  periodOptions,
  onPeriodChange,
  students,
  achievements,
  setStudents,
  setAchievements,
  go,
  onLogin,
  notify,
  logout,
}: {
  role: Role | null;
  user: SessionUser | null;
  isChecking: boolean;
  page: Page;
  period: AcademicPeriod;
  periodOptions: AcademicPeriod[];
  onPeriodChange: (period: AcademicPeriod) => void;
  students: Student[];
  achievements: Achievement[];
  setStudents: React.Dispatch<React.SetStateAction<Student[]>>;
  setAchievements: React.Dispatch<React.SetStateAction<Achievement[]>>;
  go: (page: Page) => void;
  onLogin: (role: Role, user?: SessionUser) => void;
  notify: (message: string, type?: "success" | "error") => void;
  logout: () => void;
}) {
  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<{ message: string; type: "success" | "error" }>).detail;
      if (!detail?.message) return;
      if (detail.type === "error") {
        toast.error(detail.message);
      } else {
        toast.success(detail.message);
      }
    };
    window.addEventListener("simpatik:toast", onToast);
    return () => window.removeEventListener("simpatik:toast", onToast);
  }, []);

  const defaultPath = role ? pageToPath[rolePages[role][0]] : "/login";

  const guardPage = (targetPage: Page, child: React.ReactNode) => {
    if (!role) return null;
    if (!canAccessPage(role, targetPage)) {
      return <Navigate to={defaultPath} replace />;
    }
    if (user?.mustChangePassword) {
      return (
        <ForceChangePasswordCard
          notify={notify}
          logout={logout}
          onChanged={() => {
            const nextUser: SessionUser = { ...user, mustChangePassword: false };
            localStorage.setItem("user", JSON.stringify(nextUser));
            onLogin(role, nextUser);
          }}
        />
      );
    }
    const visiblePage = canAccessPage(role, page) ? page : rolePages[role][0];
    return (
      <AppShell
        role={role}
        user={user}
        page={visiblePage}
        go={go}
        period={period}
        periodOptions={periodOptions}
        onPeriodChange={onPeriodChange}
      >
        {child}
      </AppShell>
    );
  };

  return (
    <>
      <Routes>
      {/* Halaman login — publik */}
      <Route path="/login" element={<Login onLogin={onLogin} />} />

      {/* Semua rute terproteksi */}
      <Route element={<ProtectedRoute role={role} isChecking={isChecking} />}>
        <Route
          path="/dashboard"
          element={guardPage(
            "dashboard",
            <Dashboard
              role={role!}
              user={user}
              period={period}
              students={students}
              achievements={achievements}
              go={go}
            />
          )}
        />
        <Route
          path="/students"
          element={guardPage(
            "students",
            <StudentsPage role={role!} students={students} setStudents={setStudents} notify={notify} />
          )}
        />
        <Route
          path="/master/teachers"
          element={guardPage("teachers", <MasterPage type="teachers" notify={notify} readOnly={role === "kepsek"} />)}
        />
        <Route
          path="/master/classes"
          element={guardPage("classes", <MasterPage type="classes" notify={notify} readOnly={role === "kepsek"} />)}
        />
        <Route
          path="/master/subjects"
          element={guardPage("subjects", <MasterPage type="subjects" notify={notify} readOnly={role === "kepsek"} />)}
        />
        <Route
          path="/master/assignments"
          element={guardPage("assignments", <MasterPage type="assignments" notify={notify} readOnly={role === "kepsek"} />)}
        />
        <Route
          path="/master/academic-years"
          element={guardPage("academicYears", <AcademicYearView notify={notify} />)}
        />
        <Route
          path="/master/parents"
          element={guardPage("parents", <ParentsView notify={notify} />)}
        />
        <Route
          path="/grades"
          element={guardPage(
            "grades",
            <GradesPage
              students={students}
              setStudents={setStudents}
              notify={notify}
              readOnly={role === "kepsek"}
              period={period}
            />
          )}
        />
        <Route
          path="/attendance"
          element={guardPage(
            "attendance",
            <AttendancePage
              students={students}
              setStudents={setStudents}
              notify={notify}
              readOnly={role === "kepsek"}
              period={period}
            />
          )}
        />
        <Route
          path="/achievements"
          element={guardPage(
            "achievements",
            <AchievementsPage
              role={role!}
              achievements={achievements}
              setAchievements={setAchievements}
              students={students}
              notify={notify}
            />
          )}
        />
        <Route
          path="/tahfidz"
          element={guardPage("tahfidz", <TahfidzView role={role!} students={students} notify={notify} period={period} />)}
        />
        <Route
          path="/monitoring"
          element={guardPage(
            "monitoring",
            <MonitoringPage
              students={students}
              period={period}
              periodOptions={periodOptions}
            />
          )}
        />
        <Route
          path="/reports"
          element={guardPage(
            "reports",
            <ReportsPage
              role={role!}
              students={students}
              achievements={achievements}
              notify={notify}
              period={period}
              periodOptions={periodOptions}
            />
          )}
        />
        <Route
          path="/security"
          element={guardPage("security", <SecurityPage role={role!} user={user} logout={logout} notify={notify} />)}
        />
        <Route path="/help" element={guardPage("help", <HelpPage />)} />

        {/* Rute Portal Orang Tua */}
        <Route
          path="/ortu/dashboard"
          element={guardPage("dashboard-ortu", <ParentDashboardView notify={notify} period={period} go={go} logout={logout} />)}
        />
        <Route
          path="/ortu/nilai"
          element={guardPage("nilai-anak", <ParentGradesView notify={notify} period={period} />)}
        />
        <Route
          path="/ortu/kehadiran"
          element={guardPage("kehadiran-anak", <ParentAttendanceView notify={notify} period={period} />)}
        />
        <Route
          path="/ortu/prestasi"
          element={guardPage("prestasi-anak", <ParentAchievementsView notify={notify} />)}
        />
        <Route
          path="/ortu/catatan"
          element={guardPage("catatan-anak", <ParentNotesView notify={notify} />)}
        />
        <Route
          path="/ortu/tahfidz"
          element={guardPage("tahfidz-anak", <ParentTahfidzView notify={notify} period={period} />)}
        />
        <Route
          path="/ortu/rapor"
          element={guardPage("rapor-anak", <ParentRaporView notify={notify} period={period} />)}
        />
        <Route
          path="/notifikasi"
          element={guardPage("notifikasi", <NotificationsView notify={notify} />)}
        />
      </Route>

      {/* Root & fallback 404 */}
      <Route path="/" element={<Navigate to={defaultPath} replace />} />
      <Route path="*" element={<Navigate to={defaultPath} replace />} />
    </Routes>
    <Toaster
      position="bottom-right"
      richColors
      closeButton
      expand={false}
      toastOptions={{ duration: 3500 }}
    />
    </>
  );
}
