import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, ExternalLink, FileText, Loader2, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { deliverFile } from '@/lib/download';
import { listGuides, type Guide } from '@/lib/guides';
import { validateGuide } from '@/lib/onboarding';
import { canManageGuides } from '@/lib/store-access';
import { useNovaAuth } from './auth-context';

export function GuideLibrary({ manage = false }: { manage?: boolean }) {
  const { user, role } = useNovaAuth();
  const canManage = manage && canManageGuides(role);
  const [busy, setBusy] = useState(false);
  const [prepared, setPrepared] = useState<{ blob: Blob; name: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const guides = useQuery({ queryKey: ['nova-guides'], queryFn: listGuides });

  async function upload(file: File) {
    if (!user || !canManage) return;
    const validation = validateGuide(file);
    if (validation) { toast.error(validation); return; }
    setBusy(true);
    try {
      const safe = file.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9._-]/g, '_');
      const { error } = await supabase.storage.from('nova-guides').upload(`${user.id}/${Date.now()}-${safe}`, file, { contentType: file.type });
      if (error) throw error;
      await client.invalidateQueries({ queryKey: ['nova-guides'] });
      toast.success('Guide importé et disponible dans les ressources des hôtesses autorisées.');
    } catch { toast.error('Le guide n’a pas pu être importé. Réessayez.'); }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = ''; }
  }

  async function prepare(guide: Guide) {
    setBusy(true);
    try {
      const { data, error } = await supabase.storage.from('nova-guides').download(guide.path);
      if (error || !data) throw error;
      setPrepared({ blob: data, name: guide.name });
    } catch { toast.error('Impossible de charger le guide. Réessayez.'); }
    finally { setBusy(false); }
  }

  async function remove(guide: Guide) {
    if (!canManage || !window.confirm(`Supprimer « ${guide.name} » des ressources ?`)) return;
    setBusy(true);
    const { error } = await supabase.storage.from('nova-guides').remove([guide.path]);
    setBusy(false);
    if (error) { toast.error('La suppression a échoué.'); return; }
    await client.invalidateQueries({ queryKey: ['nova-guides'] });
    toast.success('Guide supprimé des ressources.');
  }

  return (
    <>
      <div className="resource-toolbar">
        <span className="text-sm text-muted-foreground">{guides.data?.length ?? 0} guide{(guides.data?.length ?? 0) > 1 ? 's' : ''}</span>
        {canManage && <>
          <Button disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? <Loader2 className="animate-spin" /> : <Upload />}Téléverser un guide</Button>
          <input ref={fileRef} className="hidden" type="file" accept="application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={event => { const file = event.target.files?.[0]; if (file) void upload(file); }} />
        </>}
      </div>
      {guides.isPending ? <div className="empty-state"><Loader2 className="animate-spin" /><p>Chargement des guides…</p></div> : guides.isError ? <div className="empty-state"><p>La bibliothèque n’a pas pu être chargée.</p><Button variant="outline" onClick={() => guides.refetch()}>Réessayer</Button></div> : guides.data?.length === 0 ? <div className="empty-state"><FileText size={38} /><h2>{canManage ? 'Aucun guide importé' : 'Le guide Nova Store arrive bientôt'}</h2><p>{canManage ? 'Téléversez le guide officiel pour le partager avec les hôtesses autorisées.' : 'Le guide sera disponible après sa publication par un super admin.'}</p><span className="text-xs text-muted-foreground">PDF ou Word (.docx) · 20 Mo maximum</span></div> : <div className="document-list">{guides.data?.map(guide => <div className="document-row" key={guide.path}><FileText className="shrink-0 text-primary" /><div className="min-w-0 flex-1"><h3 className="break-words font-medium">{guide.name}</h3><span className="text-xs text-muted-foreground">Guide partagé · {guide.name.toLowerCase().endsWith('.pdf') ? 'PDF' : 'Word'}</span></div><Button variant="outline" disabled={busy} onClick={() => void prepare(guide)}><Download />Consulter</Button>{canManage && <Button variant="ghost" size="icon" title="Supprimer le guide" aria-label={`Supprimer ${guide.name}`} disabled={busy} onClick={() => void remove(guide)}><Trash2 /></Button>}</div>)}</div>}
      <p className="mt-5 text-xs text-muted-foreground">{canManage ? 'PDF ou Word (.docx) · 20 Mo maximum · Le guide est visible immédiatement dans les ressources.' : 'Documents mis à disposition par les super admins Nova.'}</p>
      <Dialog open={!!prepared} onOpenChange={open => { if (!open) setPrepared(null); }}>
        <DialogContent className="w-[calc(100%-2rem)] rounded-lg"><DialogTitle className="break-words pr-5">{prepared?.name}</DialogTitle><DialogDescription>Votre guide est prêt.</DialogDescription><div className="flex flex-wrap gap-3"><Button onClick={() => { if (prepared) void deliverFile(prepared.blob, prepared.name); }}><Download />Télécharger</Button>{prepared?.blob.type === 'application/pdf' && <Button variant="outline" onClick={() => { if (!prepared) return; const url = URL.createObjectURL(prepared.blob); window.open(url, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(url), 60000); }}><ExternalLink />Ouvrir le PDF</Button>}</div></DialogContent>
      </Dialog>
    </>
  );
}
