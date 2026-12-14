import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { topics } from '@/lib/onboarding';
import { useNovaAuth } from './auth-context';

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

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { user, role } = useNovaAuth();
  const [learnerId, setLearnerId] = useState<string | null>(null);
  const [completed, setCompleted] = useState<string[]>([]);
  const completedRef = useRef<string[]>([]);

  useEffect(() => {
    completedRef.current = [];
    setCompleted([]);
    setLearnerId(null);
  }, [user?.id]);

  function applyCompleted(next: string[]) {
    completedRef.current = next;
    setCompleted(next);
  }

  function chooseLearner(id: string, saved: string[]) {
    const valid = saved.filter(topicId => topics.some(topic => topic.id === topicId));
    setLearnerId(id);
    applyCompleted(valid);
  }

  function toggle(id: string) {
    const previous = completedRef.current;
    const next = previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id];
    applyCompleted(next);
    if (!learnerId || !user || role !== 'accueil') return;
    void supabase
      .from('learners')
      .update({ completed: next, updated_at: new Date().toISOString() })
      .eq('id', learnerId)
      .eq('user_id', user.id)
      .then(({ error }) => {
        if (error) toast.error('La progression n’a pas pu être enregistrée. Réessayez.');
      });
  }

  return (
    <ProgressContext.Provider value={{ completed, learnerId, chooseLearner, toggle }}>
      {children}
    </ProgressContext.Provider>
  );
}

export const useProgress = () => useContext(ProgressContext);
