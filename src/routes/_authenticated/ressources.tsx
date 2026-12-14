import { createFileRoute } from '@tanstack/react-router';
import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Upload, Download, FileText, Trash2, Loader2, ShieldCheck, BookOpen, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { validateGuide } from '@/lib/onboarding';
import { deliverFile } from '@/lib/download';
import { toast } from 'sonner';

export const Route = createFileRoute('/_authenticated/ressources')({
  head: () => ({ meta: [
    { title: 'Ressources & guide Nova Store · Nova Onboard' },
    { name: 'description', content: 'Retrouvez et partagez le guide officiel Nova Store et les documents utiles à votre mission.' },
    { property: 'og:title', content: 'Ressources · Nova Onboard' },
    { property: 'og:description', content: 'Vos guides et documents professionnels, au même endroit.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Ressources,
});

type Guide = { name: string; path: string; owner: string };
async function listGuides() {
  const { data, error } = await supabase.storage.from('nova-guides').list('', { limit: 1000 });
  if (error) throw error;
  const groups = await Promise.all((data ?? []).filter(file => !file.id).map(async folder => {
    const result = await supabase.storage.from('nova-guides').list(folder.name, { limit: 1000, sortBy: { column: 'created_at', order: 'desc' } });
    if (result.error) throw result.error;
    return (result.data ?? []).filter(file => file.id).map(file => ({ name: file.name.replace(/^\d+-/, ''), path: `${folder.name}/${file.name}`, owner: folder.name }));
  }));
  return groups.flat();
}

function Ressources() {
  const { userId } = Route.useRouteContext();
  const [busy, setBusy] = useState(false);
  const [prepared, setPrepared] = useState<{ blob: Blob; name: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const guides = useQuery({ queryKey: ['nova-guides'], queryFn: listGuides });

  async function upload(file: File) {
    const validation = validateGuide(file);
    if (validation) { toast.error(validation); return; }
    setBusy(true);
    try {
      const safe = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]/g, '_');
      const { error } = await supabase.storage.from('nova-guides').upload(`${userId}/${Date.now()}-${safe}`, file, { contentType: file.type });
      if (error) throw error;
      await client.invalidateQueries({ queryKey: ['nova-guides'] });
      toast.success('Document importé et partagé avec les hôtesses connectées.');
    } catch { toast.error('Le document n’a pas pu être importé. Réessayez.'); }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = ''; }
  }

  async function prepare(guide: Guide) {
    setBusy(true);
    try {
      const { data, error } = await supabase.storage.from('nova-guides').download(guide.path);
      if (error || !data) throw error;
      setPrepared({ blob: data, name: guide.name });
    } catch { toast.error('Impossible de charger le document. Réessayez.'); }
    finally { setBusy(false); }
  }

  async function remove(guide: Guide) {
    if (!window.confirm('Supprimer ce document partagé ?')) return;
    const { error } = await supabase.storage.from('nova-guides').remove([guide.path]);
    if (error) { toast.error('La suppression a échoué.'); return; }
    await client.invalidateQueries({ queryKey: ['nova-guides'] });
    toast.success('Document supprimé.');
  }

  return (
    <main className="page-content">
      <span className="eyebrow">VOS REPÈRES AU QUOTIDIEN</span>
      <h1 className="page-title">Ressources</h1>
      <p className="page-subtitle">Le guide Nova Store et les documents de votre mission.</p>
      <section className="resources-heading"><BookOpen size={30} className="text-primary" /><div><h2>La bibliothèque Nova</h2><p>Guides partagés avec les hôtesses connectées.</p></div><ShieldCheck size={23} className="ml-auto text-success" /></section>
      <div className="resource-toolbar"><span className="text-sm text-muted-foreground">{guides.data?.length ?? 0} document{guides.data?.length === 1 ? '' : 's'}</span><Button disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? <Loader2 className="animate-spin" /> : <Upload />}Importer un guide</Button><input ref={fileRef} className="hidden" type="file" accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={event => { const file = event.target.files?.[0]; if (file) void upload(file); }} /></div>
      {guides.isPending ? <div className="empty-state"><Loader2 className="animate-spin" /><p>Chargement des guides…</p></div> : guides.isError ? <div className="empty-state"><p>La bibliothèque n’a pas pu être chargée.</p><Button variant="outline" onClick={() => guides.refetch()}>Réessayer</Button></div> : guides.data?.length === 0 ? <div className="empty-state"><FileText size={38} /><h2>Le guide Nova Store arrive bientôt</h2><p>Aucun document partagé pour le moment.</p><span className="text-xs text-muted-foreground">PDF ou Word (.docx) · 20 Mo maximum</span></div> : <div className="document-list">{guides.data?.map(guide => <div className="document-row" key={guide.path}><FileText className="shrink-0 text-primary" /><div className="min-w-0 flex-1"><h3 className="break-words font-medium">{guide.name}</h3><span className="text-xs text-muted-foreground">Document partagé · {guide.name.toLowerCase().endsWith('.pdf') ? 'PDF' : 'Word'}</span></div><Button variant="outline" disabled={busy} onClick={() => void prepare(guide)}><Download />Consulter</Button>{guide.owner === userId && <Button variant="ghost" size="icon" title="Supprimer le document" aria-label={`Supprimer ${guide.name}`} onClick={() => void remove(guide)}><Trash2 /></Button>}</div>)}</div>}
      <p className="mt-5 text-xs text-muted-foreground">PDF ou Word (.docx) · 20 Mo maximum · Importez uniquement des documents destinés à l’équipe.</p>
      <Dialog open={!!prepared} onOpenChange={open => { if (!open) setPrepared(null); }}><DialogContent className="w-[calc(100%-2rem)] rounded-lg"><DialogTitle className="break-words pr-5">{prepared?.name}</DialogTitle><DialogDescription>Votre document est prêt.</DialogDescription><div className="flex flex-wrap gap-3"><Button onClick={() => { if (prepared) void deliverFile(prepared.blob, prepared.name); }}><Download />Télécharger</Button>{prepared?.blob.type === 'application/pdf' && <Button variant="outline" onClick={() => { if (!prepared) return; const url = URL.createObjectURL(prepared.blob); window.open(url, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(url), 60000); }}><ExternalLink />Ouvrir le PDF</Button>}</div></DialogContent></Dialog>
    </main>
  );
}
