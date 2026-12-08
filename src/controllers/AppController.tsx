import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { pageToPath, rolePages } from "../models/app";
import { getAvailableAcademicPeriods, mapSemesterToAcademicPeriod, type AcademicPeriod } from "../utils/period";
import { AppView } from "../views/AppView";
import { useAcademicData } from "./academicController";
import { useNavigation } from "./navigationController";
import { useSession } from "./sessionController";

export default function AppController() {
  const notify = (message: string, type: "success" | "error" = "success") => {
    window.dispatchEvent(new CustomEvent("simpatik:toast", { detail: { message, type } }));
  };

  const { role, user, isChecking, login, logout } = useSession();
  const { page, go } = useNavigation(role);
  const { students, achievements, setStudents, setAchievements } = useAcademicData(role, notify);
  const fallbackPeriods = useMemo(() => getAvailableAcademicPeriods(), []);
  const [periodOptions, setPeriodOptions] = useState<AcademicPeriod[]>(fallbackPeriods);
  const [period, setPeriod] = useState<AcademicPeriod>(fallbackPeriods[0]);
  const navigate = useNavigate();

  useEffect(() => {
    if (!role) return;
    let active = true;
    api
      .semesters()
      .then((list) => {
        if (!active || !Array.isArray(list) || list.length === 0) return;
        const mapped = list
          .filter((s) => s.tahunAjaran?.nama !== "0000/0000")
          .map(mapSemesterToAcademicPeriod);
        if (!mapped.length) return;
        setPeriodOptions(mapped);
        const activeSem = mapped.find((m) => m.isAktif) ?? mapped[0];
        setPeriod(activeSem);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [role]);

  return (
    <AppView
      role={role}
      user={user}
      isChecking={isChecking}
      page={page}
      period={period}
      periodOptions={periodOptions}
      onPeriodChange={setPeriod}
      students={students}
      achievements={achievements}
      setStudents={setStudents}
      setAchievements={setAchievements}
      go={go}
      onLogin={(nextRole, nextUser) => {
        login(nextRole, nextUser);
        const landing = pageToPath[rolePages[nextRole][0]];
        navigate(landing, { replace: true });
      }}
      notify={notify}
      logout={() => {
        logout();
        navigate("/login", { replace: true });
      }}
    />
  );
}
