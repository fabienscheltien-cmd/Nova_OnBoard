import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { UserPlus, ArrowRight, Check } from 'lucide-react';
import { topics } from '@/lib/onboarding';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useProgress } from '@/components/nova/progress-context';

export const Route = createFileRoute('/_authenticated/apprenants')({
  head: () => ({ meta: [
    { title: 'Choisir un apprenant · Nova Onboard' },
    { name: 'description', content: 'Choisir la personne qui suit le parcours Nova.' },
    { property: 'og:title', content: 'Apprenants · Nova Onboard' },
    { property: 'og:description', content: 'Votre parcours individuel Nova.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: Apprenants,
});

function Apprenants() {
  const { userId } = Route.useRouteContext();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const client = useQueryClient();
  const navigate = useNavigate();
  const { chooseLearner, learnerId } = useProgress();
  const learners = useQuery({
    queryKey: ['learners', userId],
    queryFn: async () => {
      const { data, error } = await supabase.from('learners').select('id,name,completed').eq('user_id', userId).order('updated_at', { ascending: false }).limit(100);
      if (error) throw error;
      return data;
    },
  });

  async function choose(id: string, completed: string[]) {
    chooseLearner(id, completed);
    await navigate({ to: '/parcours' });
  }

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    setError('');
    const { data, error } = await supabase.from('learners').insert({ user_id: userId, name: name.trim() }).select('id,completed').single();
    setBusy(false);
    if (error || !data) { setError('Impossible de créer cet apprenant.'); return; }
    setName('');
    await client.invalidateQueries({ queryKey: ['learners'] });
    await choose(data.id, data.completed);
  }

  return (
    <main className="page-content">
      <span className="eyebrow">VOTRE PARCOURS INDIVIDUEL</span>
      <h1 className="page-title">Qui suit le parcours ?</h1>
      <p className="page-subtitle">Choisissez une personne pour retrouver et enregistrer sa progression.</p>
      <div className="mt-8 max-w-2xl space-y-3">
        {learners.data?.map(learner => <Button key={learner.id} variant="outline" className="h-auto w-full justify-between px-5 py-4" onClick={() => void choose(learner.id, learner.completed)}><span className="flex items-center gap-3">{learnerId === learner.id && <Check className="text-success" />}{learner.name}</span><span className="flex items-center gap-3 text-xs text-muted-foreground">{learner.completed.length} / {topics.length}<ArrowRight /></span></Button>)}
      </div>
      {learners.isError && <p role="alert" className="mt-4 text-destructive">Impossible de charger les apprenants.</p>}
      <form onSubmit={add} className="mt-8 flex max-w-lg flex-wrap gap-3">
        <label htmlFor="learner-name" className="w-full text-sm font-medium">Prénom et nom</label>
        <Input id="learner-name" value={name} maxLength={120} onChange={event => setName(event.target.value)} required className="min-w-0 flex-1" />
        <Button disabled={busy || !name.trim()} type="submit"><UserPlus />Commencer</Button>
      </form>
      {error && <p role="alert" className="mt-3 text-destructive">{error}</p>}
    </main>
  );
}
