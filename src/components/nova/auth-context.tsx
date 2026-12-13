import { createContext, useContext, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import type { StoreRole } from '@/lib/store-access';
const AuthContext = createContext<{user: User | null; role: StoreRole | null; ready: boolean}>({ user: null, role: null, ready: false });
export function AuthProvider({children}: {children: ReactNode}) {
  const access = useQuery({ queryKey: ['nova-access'], retry: false, queryFn: async () => {
    const {data,error} = await supabase.auth.getUser();
    if (error || !data.user) return {user: null, role: null};
    const role = await supabase.from('user_roles').select('role').eq('user_id',data.user.id).maybeSingle();
    const value = role.data?.role;
    if (value !== 'accueil' && value !== 'super_admin') return {user: null,role: null};
    return {user: data.user, role: value};
  } });
  return <AuthContext.Provider value={{user: access.data?.user ?? null, role: access.data?.role as StoreRole | null ?? null, ready: !access.isPending}}>{children}</AuthContext.Provider>;
}
export const useNovaAuth = () => useContext(AuthContext);
