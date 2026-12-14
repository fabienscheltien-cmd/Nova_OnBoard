import { createFileRoute } from '@tanstack/react-router';
import { useState } from 'react';
import { CheckCircle2, ClipboardCheck } from 'lucide-react';
import { readiness } from '@/lib/onboarding';
import { Checkbox } from '@/components/ui/checkbox';

export const Route = createFileRoute('/_authenticated/checklist')({
  head: () => ({ meta: [
    { title: 'Ma check-list · Nova Onboard' },
    { name: 'description', content: 'Les vérifications essentielles avant votre première mission d’accueil Nova.' },
    { property: 'og:title', content: 'Ma check-list · Nova Onboard' },
    { property: 'og:description', content: 'Préparez votre premier jour avec sérénité.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Checklist,
});

function Checklist() {
  const [checked, setChecked] = useState<number[]>([]);
  return <main className="page-content"><span className="eyebrow">PRÊTE POUR VOTRE MISSION</span><h1 className="page-title">Ma check-list</h1><p className="page-subtitle">Les derniers repères avant de franchir la porte.</p><div className="checklist-layout"><section>{readiness.map((text, index) => <label key={text} className={`checklist-row ${checked.includes(index) ? 'checked' : ''}`}><Checkbox checked={checked.includes(index)} onCheckedChange={() => setChecked(old => old.includes(index) ? old.filter(value => value !== index) : [...old, index])} /><span>{text}</span></label>)}</section><aside className="checklist-summary"><ClipboardCheck size={32} className="text-primary" /><h2>{checked.length === readiness.length ? 'Tout est prêt !' : 'Chaque détail compte.'}</h2><p>{checked.length} / {readiness.length} vérifications effectuées</p><progress value={checked.length} max={readiness.length} />{checked.length === readiness.length ? <div className="mt-5 flex items-center gap-2 text-success"><CheckCircle2 /> Belle première mission !</div> : <p className="mt-5 text-sm leading-6">En cas de doute, faites le point avec votre référent avant votre prise de poste.</p>}<p className="progress-note mt-5">Cette check-list reste cochée tant que cette page est ouverte.</p></aside></div></main>;
}
