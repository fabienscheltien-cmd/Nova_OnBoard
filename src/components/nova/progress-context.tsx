import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { topics } from "@/lib/onboarding";
import { useNovaAuth } from "./auth-context";

type ProgressContextValue = {
  completed: string[];
  learnerId: string | null;
  chooseLearner: (id: string, completed: string[]) => void;
  toggle: (id: string) => void;
};

const ProgressContext = createContext<ProgressContextValue>({
  completed: [],
  learnerId: null,
  chooseLearner: () => {},
  toggle: () => {},
});

const storageKey = (userId: string) => `nova-onboard:learner:${userId}`;
function readSavedLearner(userId: string) {
  try {
    return localStorage.getItem(storageKey(userId));
  } catch {
    return null;
  }
}
function rememberLearner(userId: string, learnerId: string) {
  try {
    localStorage.setItem(storageKey(userId), learnerId);
  } catch {
    /* stockage indisponible */
  }
}
function forgetLearner(userId: string) {
  try {
    localStorage.removeItem(storageKey(userId));
  } catch {
    /* stockage indisponible */
  }
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { user, role } = useNovaAuth();
  const [learnerId, setLearnerId] = useState<string | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);
  const completedRef = useRef<string[]>([]);

  useEffect(() => {
    completedRef.current = [];
    setCompleted([]);
    setLearnerId(null);
    if (!user || role !== "accueil") return;
    let cancelled = false;
    const saved = readSavedLearner(user.id);
    if (!saved) return;
    void supabase
      .from("learners")
      .select("id,completed")
      .eq("id", saved)
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (cancelled) return;
        if (!data) {
          forgetLearner(user.id);
          return;
        }
        const valid = data.completed.filter((topicId) =>
          topics.some((topic) => topic.id === topicId),
        );
        setLearnerId(data.id);
        completedRef.current = valid;
        setCompleted(valid);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, role]);

  function applyCompleted(next: string[]) {
    completedRef.current = next;
    setCompleted(next);
  }

  function chooseLearner(id: string, saved: string[]) {
    const valid = saved.filter((topicId) => topics.some((topic) => topic.id === topicId));
    setLearnerId(id);
    applyCompleted(valid);
    if (user) rememberLearner(user.id, id);
  }

  function toggle(id: string) {
    const previous = completedRef.current;
    const next = previous.includes(id)
      ? previous.filter((value) => value !== id)
      : [...previous, id];
    applyCompleted(next);
    if (role !== "accueil" || !user) return;
    if (!learnerId) {
      toast.error(
        "Choisissez d’abord la personne qui suit le parcours pour enregistrer sa progression.",
      );
      return;
    }
    void supabase
      .from("learners")
      .update({ completed: next, updated_at: new Date().toISOString() })
      .eq("id", learnerId)
      .eq("user_id", user.id)
      .then(({ error }) => {
        if (error) toast.error("La progression n’a pas pu être enregistrée. Réessayez.");
      });
  }

  return (
    <ProgressContext.Provider value={{ completed, learnerId, chooseLearner, toggle }}>
      {children}
    </ProgressContext.Provider>
  );
}

export const useProgress = () => useContext(ProgressContext);
