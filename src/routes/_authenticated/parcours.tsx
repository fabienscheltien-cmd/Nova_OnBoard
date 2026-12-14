import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { BookOpen, Search, Route as RouteIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { searchTopics, topics } from '@/lib/onboarding';
import { TopicCard } from '@/components/nova/topic-card';
import { supabase } from '@/integrations/supabase/client';

const kindLabels: Record<string, string> = { chapitre: 'Chapitre', module: 'Module', media: 'Média', quiz: 'Quiz' };

export const Route = createFileRoute('/_authenticated/parcours')({
  head: () => ({ meta: [
    { title: 'Mon parcours · Nova Onboard' },
    { name: 'description', content: `${topics.length} thèmes pour maîtriser l’accueil, le téléphone, la tenue, les outils et les réflexes professionnels.` },
    { property: 'og:title', content: 'Mon parcours · Nova Onboard' },
    { property: 'og:description', content: 'Les soft skills et hard skills indispensables aux hôtesses d’accueil.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Parcours,
});

function Parcours() {
  const [query, setQuery] = useState('');
  const [skill, setSkill] = useState('Tous les thèmes');
  const found = searchTopics(query, skill);
  const extras = useQuery({
    queryKey: ['onboard-contents'],
    queryFn: async () => {
      const { data, error } = await supabase.from('onboard_contents').select('id,kind,title,body,position').eq('published', true).order('position').order('created_at');
      if (error) throw error;
      return data;
    },
  });
  return (
    <main className="page-content">
      <span className="eyebrow">APPRENDRE À VOTRE RYTHME</span>
      <h1 className="page-title">Mon parcours</h1>
      <p className="page-subtitle">Les bons gestes. Les bons mots. La bonne attitude.</p>
      <div className="filter-bar"><div className="segmented">{['Tous les thèmes', 'Soft skills', 'Hard skills'].map(value => <Button key={value} variant="ghost" aria-pressed={skill === value} className={skill === value ? 'selected' : ''} onClick={() => setSkill(value)}>{value}</Button>)}</div><div className="search-field"><Search size={17} /><Input value={query} onChange={event => setQuery(event.target.value)} aria-label="Rechercher un thème" placeholder="Rechercher un thème…" /></div></div>
      <div className="mb-5 flex items-center gap-2 text-xs text-muted-foreground"><RouteIcon size={15} />{found.length} thème{found.length > 1 ? 's' : ''}</div>
      <div className="all-topics-grid">{found.map((topic, index) => <TopicCard key={topic.id} topic={topic} index={index} />)}</div>
      {found.length === 0 && <div className="empty-state"><Search /><h2>Aucun thème trouvé</h2><p>Essayez un autre mot ou affichez tous les thèmes.</p><Button variant="outline" onClick={() => { setQuery(''); setSkill('Tous les thèmes'); }}>Réinitialiser la recherche</Button></div>}
      {(extras.data?.length ?? 0) > 0 && <section className="extra-content"><div className="section-heading"><div><span className="eyebrow">POUR ALLER PLUS LOIN</span><h2>Contenus complémentaires</h2></div><BookOpen className="text-primary" /></div><div className="extra-content-list">{extras.data?.map(content => <article key={content.id}><span className="eyebrow">{kindLabels[content.kind] ?? content.kind}</span><h3>{content.title}</h3>{content.body && <p>{content.body}</p>}</article>)}</div></section>}
    </main>
  );
}
