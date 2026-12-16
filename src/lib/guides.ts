import { supabase } from '@/integrations/supabase/client';

export type Guide = { name: string; path: string; owner: string };

export async function listGuides(): Promise<Guide[]> {
  const { data, error } = await supabase.storage.from('nova-guides').list('', { limit: 1000 });
  if (error) throw error;
  const groups = await Promise.all((data ?? []).filter(file => !file.id).map(async folder => {
    const result = await supabase.storage.from('nova-guides').list(folder.name, { limit: 1000, sortBy: { column: 'created_at', order: 'desc' } });
    if (result.error) throw result.error;
    return (result.data ?? []).filter(file => file.id).map(file => ({
      name: file.name.replace(/^\d+-/, ''),
      path: `${folder.name}/${file.name}`,
      owner: folder.name,
    }));
  }));
  return groups.flat().sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
