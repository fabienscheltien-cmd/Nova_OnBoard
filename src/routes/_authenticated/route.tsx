import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';
export const Route = createFileRoute('/_authenticated')({
  ssr: false,
  beforeLoad: async () => {
    const {data} = await supabase.auth.getUser();
    if (!data.user) throw redirect({to:'/'});
    const {data: role} = await supabase.from('user_roles').select('role').eq('user_id',data.user.id).maybeSingle();
    if (!role) throw redirect({to:'/'});
    return {role: role.role, userId: data.user.id};
  },
  component: Outlet,
});
