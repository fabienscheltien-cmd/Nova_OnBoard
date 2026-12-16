import { createFileRoute } from '@tanstack/react-router';
import { ShieldCheck, BookOpen } from 'lucide-react';
import { GuideLibrary } from '@/components/nova/guide-library';

export const Route = createFileRoute('/_authenticated/ressources')({
  head: () => ({ meta: [
    { title: 'Ressources & guide Nova Store · Nova Onboard' },
    { name: 'description', content: 'Consultez le guide officiel Nova Store et les documents utiles à votre mission.' },
    { property: 'og:title', content: 'Ressources · Nova Onboard' },
    { property: 'og:description', content: 'Vos guides et documents professionnels, au même endroit.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Ressources,
});

function Ressources() {
  return (
    <main className="page-content">
      <span className="eyebrow">VOS REPÈRES AU QUOTIDIEN</span>
      <h1 className="page-title">Ressources</h1>
      <p className="page-subtitle">Le guide Nova Store et les documents de votre mission.</p>
      <section className="resources-heading"><BookOpen size={30} className="text-primary" /><div><h2>La bibliothèque Nova</h2><p>Guides partagés avec les hôtesses autorisées.</p></div><ShieldCheck size={23} className="ml-auto text-success" /></section>
      <GuideLibrary />
    </main>
  );
}
