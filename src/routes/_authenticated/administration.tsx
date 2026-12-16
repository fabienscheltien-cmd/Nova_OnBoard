import { createFileRoute, redirect } from '@tanstack/react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowDown, ArrowUp, BookOpen, FilePenLine, FolderOpen, Loader2, Plus, Trash2, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { topics } from '@/lib/onboarding';
import { GuideLibrary } from '@/components/nova/guide-library';

type Content = {
  id: string;
  kind: string;
  title: string;
  body: string;
  position: number;
  published: boolean;
  created_at: string;
};
type Draft = { id?: string; kind: string; title: string; body: string; published: boolean; position: number };
const kindLabels: Record<string, string> = { chapitre: 'Chapitre', module: 'Module', media: 'Média', quiz: 'Quiz' };

export const Route = createFileRoute('/_authenticated/administration')({
  beforeLoad: ({ context }) => {
    if (context.role !== 'super_admin') throw redirect({ to: '/apprenants', replace: true });
  },
  head: () => ({ meta: [
    { title: 'Administration · Nova Onboard' },
    { name: 'description', content: 'Gestion des contenus Nova Onboard et suivi des apprenants.' },
    { property: 'og:title', content: 'Administration · Nova Onboard' },
    { property: 'og:description', content: 'L’espace réservé aux super admins Nova Onboard.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: Administration,
});

function Administration() {
  const client = useQueryClient();
  const [tab, setTab] = useState<'contenu' | 'suivi' | 'guides'>('contenu');
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const contents = useQuery({
    queryKey: ['admin-contents'],
    queryFn: async () => {
      const { data, error } = await supabase.from('onboard_contents').select('*').order('position').order('created_at');
      if (error) throw error;
      return data as Content[];
    },
  });
  const learners = useQuery({
    queryKey: ['admin-learners'],
    queryFn: async () => {
      const { data, error } = await supabase.from('learners').select('*').order('updated_at', { ascending: false }).limit(500);
      if (error) throw error;
      return data;
    },
  });
  const profiles = useQuery({
    queryKey: ['admin-profiles'],
    queryFn: async () => {
      const { data, error } = await supabase.from('profiles').select('user_id,email,site_name');
      if (error) throw error;
      return data;
    },
  });

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!draft || !draft.title.trim()) return;
    setBusy(true);
    setError('');
    const values = { kind: draft.kind, title: draft.title.trim(), body: draft.body.trim(), published: draft.published, position: draft.position };
    const result = draft.id
      ? await supabase.from('onboard_contents').update(values).eq('id', draft.id)
      : await supabase.from('onboard_contents').insert(values);
    setBusy(false);
    if (result.error) { setError('Le contenu n’a pas pu être enregistré.'); return; }
    setDraft(null);
    await client.invalidateQueries({ queryKey: ['admin-contents'] });
    await client.invalidateQueries({ queryKey: ['onboard-contents'] });
  }

  async function remove(content: Content) {
    if (!window.confirm(`Supprimer « ${content.title} » ?`)) return;
    setBusy(true);
    const { error } = await supabase.from('onboard_contents').delete().eq('id', content.id);
    setBusy(false);
    if (error) { setError('Le contenu n’a pas pu être supprimé.'); return; }
    await client.invalidateQueries({ queryKey: ['admin-contents'] });
    await client.invalidateQueries({ queryKey: ['onboard-contents'] });
  }

  async function move(content: Content, direction: -1 | 1) {
    const ordered = [...(contents.data ?? [])];
    const index = ordered.findIndex(item => item.id === content.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;
    [ordered[index], ordered[target]] = [ordered[target]!, ordered[index]!];
    setBusy(true);
    const results = await Promise.all(ordered.map((item, position) => supabase.from('onboard_contents').update({ position: position + 1 }).eq('id', item.id)));
    setBusy(false);
    if (results.some(result => result.error)) { setError('L’ordre n’a pas pu être enregistré.'); return; }
    await client.invalidateQueries({ queryKey: ['admin-contents'] });
  }

  const profileByUser = new Map((profiles.data ?? []).map(profile => [profile.user_id, profile]));

  return (
    <main className="page-content">
      <span className="eyebrow">ESPACE SUPER ADMIN</span>
      <h1 className="page-title">Administration</h1>
      <p className="page-subtitle">Gérez les contenus complémentaires et suivez la progression des apprenants.</p>
      <div className="segmented admin-tabs" aria-label="Sections de l’administration">
        <Button variant="ghost" className={tab === 'contenu' ? 'selected' : ''} aria-pressed={tab === 'contenu'} onClick={() => setTab('contenu')}><BookOpen />Contenus</Button>
        <Button variant="ghost" className={tab === 'suivi' ? 'selected' : ''} aria-pressed={tab === 'suivi'} onClick={() => setTab('suivi')}><Users />Suivi des apprenants</Button>
        <Button variant="ghost" className={tab === 'guides' ? 'selected' : ''} aria-pressed={tab === 'guides'} onClick={() => setTab('guides')}><FolderOpen />Guides</Button>
      </div>
      {error && <p role="alert" className="mb-5 text-sm text-destructive">{error}</p>}
      {tab === 'contenu' ? (
        <section>
          <div className="admin-section-heading">
            <div><h2>Chapitres, modules, médias et quiz</h2><p>Les contenus publiés apparaissent dans le parcours des hôtesses.</p></div>
            <Button disabled={busy} onClick={() => { setError(''); setDraft({ kind: 'chapitre', title: '', body: '', published: false, position: (contents.data?.length ?? 0) + 1 }); }}><Plus />Ajouter</Button>
          </div>
          {contents.isPending ? <div className="empty-state"><Loader2 className="animate-spin" /></div> : contents.isError ? <div className="empty-state"><p>Impossible de charger les contenus.</p><Button variant="outline" onClick={() => contents.refetch()}>Réessayer</Button></div> : contents.data?.length === 0 ? <div className="empty-state"><BookOpen size={36} /><h2>Aucun contenu complémentaire</h2><p>Ajoutez un premier chapitre, module, média ou quiz.</p></div> : (
            <div className="admin-list">
              {contents.data?.map((content, index) => (
                <article className="admin-row" key={content.id}>
                  <div className="min-w-0 flex-1"><span className="eyebrow">{kindLabels[content.kind] ?? content.kind} · {content.published ? 'PUBLIÉ' : 'BROUILLON'}</span><h3>{content.title}</h3>{content.body && <p>{content.body}</p>}</div>
                  <div className="admin-actions">
                    <Button variant="ghost" size="icon" disabled={busy || index === 0} aria-label={`Monter ${content.title}`} onClick={() => void move(content, -1)}><ArrowUp /></Button>
                    <Button variant="ghost" size="icon" disabled={busy || index === (contents.data?.length ?? 0) - 1} aria-label={`Descendre ${content.title}`} onClick={() => void move(content, 1)}><ArrowDown /></Button>
                    <Button variant="outline" size="icon" aria-label={`Modifier ${content.title}`} onClick={() => { setError(''); setDraft({ id: content.id, kind: content.kind, title: content.title, body: content.body, published: content.published, position: content.position }); }}><FilePenLine /></Button>
                    <Button variant="ghost" size="icon" disabled={busy} aria-label={`Supprimer ${content.title}`} onClick={() => void remove(content)}><Trash2 /></Button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      ) : tab === 'suivi' ? (
        <section>
          <div className="admin-section-heading"><div><h2>Suivi des apprenants</h2><p>Progression enregistrée pour chaque personne.</p></div></div>
          {learners.isPending || profiles.isPending ? <div className="empty-state"><Loader2 className="animate-spin" /></div> : learners.isError || profiles.isError ? <div className="empty-state"><p>Impossible de charger le suivi.</p><Button variant="outline" onClick={() => { void learners.refetch(); void profiles.refetch(); }}>Réessayer</Button></div> : learners.data?.length === 0 ? <div className="empty-state"><Users size={36} /><h2>Aucun apprenant pour le moment</h2><p>Les progrès apparaîtront après le choix d’un apprenant.</p></div> : (
            <div className="tracking-list">
              {learners.data?.map(learner => {
                const profile = profileByUser.get(learner.user_id);
                const count = learner.completed.filter(id => topics.some(topic => topic.id === id)).length;
                return <article className="tracking-row" key={learner.id}><div><h3>{learner.name}</h3><p>{profile?.email ?? 'Compte Nova Store'} · {profile?.site_name ?? 'Site non renseigné'}</p></div><div className="tracking-progress"><strong>{count} / {topics.length} thèmes</strong><progress value={count} max={topics.length} /><span>Mise à jour : {new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(learner.updated_at))}</span></div></article>;
              })}
            </div>
          )}
        </section>
      ) : (
        <section>
          <div className="admin-section-heading"><div><h2>Guide Nova Store</h2><p>Téléversez les versions officielles à partager dans les ressources des hôtesses autorisées.</p></div></div>
          <GuideLibrary manage />
        </section>
      )}
      <Dialog open={!!draft} onOpenChange={open => { if (!open && !busy) setDraft(null); }}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-xl rounded-lg">
          <DialogTitle>{draft?.id ? 'Modifier le contenu' : 'Ajouter un contenu'}</DialogTitle>
          <DialogDescription>Seuls les contenus publiés sont visibles par les hôtesses.</DialogDescription>
          {draft && <form onSubmit={save} className="space-y-5">
            <div><label htmlFor="content-kind" className="mb-2 block text-sm font-medium">Type</label><select id="content-kind" className="border-input bg-background flex h-9 w-full rounded-md border px-3 text-sm" value={draft.kind} onChange={event => setDraft({ ...draft, kind: event.target.value })}>{Object.entries(kindLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
            <div><label htmlFor="content-title" className="mb-2 block text-sm font-medium">Titre</label><Input id="content-title" required maxLength={180} value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} /></div>
            <div><label htmlFor="content-body" className="mb-2 block text-sm font-medium">Contenu, consignes ou lien du média</label><textarea id="content-body" className="border-input bg-background min-h-36 w-full rounded-md border px-3 py-2 text-sm" maxLength={20000} value={draft.body} onChange={event => setDraft({ ...draft, body: event.target.value })} /></div>
            <label className="flex items-center gap-3 text-sm"><Checkbox checked={draft.published} onCheckedChange={checked => setDraft({ ...draft, published: checked === true })} />Publier ce contenu</label>
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <Button type="submit" disabled={busy || !draft.title.trim()}>{busy ? <Loader2 className="animate-spin" /> : <Plus />}{draft.id ? 'Enregistrer' : 'Créer le contenu'}</Button>
          </form>}
        </DialogContent>
      </Dialog>
    </main>
  );
}
