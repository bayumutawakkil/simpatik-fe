import { useEffect, useState } from "react";
import { api } from "../api";
import { achievementsSeed, mapAchievement, mapStudent, studentsSeed } from "../models/data";
import type { Achievement, Role, Student } from "../models/app";

export function useAcademicData(role: Role | null, notify: (message: string, type?: "success" | "error") => void) {
  const isDemo = import.meta.env.VITE_DEMO === "true";
  const [students, setStudents] = useState<Student[]>(() => (isDemo ? studentsSeed : []));
  const [achievements, setAchievements] = useState<Achievement[]>(() => (isDemo ? achievementsSeed : []));
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!role || role === "ortu") {
      setStudents([]);
      setAchievements([]);
      return;
    }
    setIsLoading(true);
    setError(null);
    Promise.all([api.students(), api.achievements()])
      .then(([remoteStudents, remoteAchievements]) => {
        setStudents(remoteStudents.map(mapStudent));
        setAchievements(remoteAchievements.map(mapAchievement));
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : "Gagal memuat data dari server";
        setError(msg);
        if (isDemo) {
          setStudents(studentsSeed);
          setAchievements(achievementsSeed);
        } else {
          notify(msg, "error");
        }
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [role]);

  return { students, achievements, setStudents, setAchievements, isLoading, error };
}
