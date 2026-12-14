import { Link, useLocation, useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { BookOpen, LayoutDashboard, Route, FolderOpen, ListChecks, ArrowUpRight, Menu, X, ChevronRight, Users, ShieldCheck, LogOut } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import logo from '@/assets/nova-onboard-logo.png.asset.json';
import { topics } from '@/lib/onboarding';
import { useProgress } from './progress-context';
import { useNovaAuth } from './auth-context';

type NavTarget = '/' | '/apprenants' | '/parcours' | '/ressources' | '/checklist' | '/administration';
type NavItem = { to: NavTarget; label: string; icon: typeof LayoutDashboard };
const publicNav: NavItem[] = [{ to: '/', label: 'Bienvenue', icon: LayoutDashboard }];
const learnerNav: NavItem[] = [
  { to: '/', label: 'Bienvenue', icon: LayoutDashboard },
  { to: '/apprenants', label: 'Apprenant', icon: Users },
  { to: '/parcours', label: 'Mon parcours', icon: Route },
  { to: '/ressources', label: 'Ressources', icon: FolderOpen },
  { to: '/checklist', label: 'Ma check-list', icon: ListChecks },
];
const adminNav: NavItem[] = [
  { to: '/', label: 'Bienvenue', icon: LayoutDashboard },
  { to: '/administration', label: 'Administration', icon: ShieldCheck },
  { to: '/parcours', label: 'Parcours', icon: Route },
  { to: '/ressources', label: 'Ressources', icon: FolderOpen },
];

export function NovaShell({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const { user, role } = useNovaAuth();
  const [mobile, setMobile] = useState(false);
  const { completed } = useProgress();
  const nav = !user ? publicNav : role === 'super_admin' ? adminNav : learnerNav;
  const currentLabel = nav.find(item => item.to === pathname)?.label ?? (pathname === '/checklist' ? 'Ma check-list' : 'Votre espace');

  async function signOut() {
    await client.cancelQueries();
    client.clear();
    await supabase.auth.signOut();
    await client.invalidateQueries({ queryKey: ['nova-access'] });
    await navigate({ to: '/', replace: true });
  }

  return (
    <div className="nova-app">
      <aside className={`sidebar ${mobile ? 'is-open' : ''}`}>
        <Link to="/" className="brand" onClick={() => setMobile(false)}>
          <img src={logo.url} alt="NOVA" />
          <span>ONBOARD</span>
        </Link>
        <div className="sidebar-label">VOTRE ESPACE D’INTÉGRATION</div>
        <nav aria-label="Navigation principale">
          {nav.map(item => (
            <Link key={item.to} to={item.to} onClick={() => setMobile(false)} className={`nav-item ${pathname === item.to ? 'active' : ''}`}>
              <item.icon size={18} />
              {item.label}
              {item.to === '/' && <span className="nav-dot" />}
            </Link>
          ))}
        </nav>
        <div className="sidebar-guide">
          <BookOpen size={22} className="text-primary" />
          <h3>Le sens de l’accueil.</h3>
          <p>Les bons réflexes, dès le premier jour.</p>
          {user ? <Link to="/parcours">Découvrir le parcours <ArrowUpRight size={14} /></Link> : <span className="text-xs text-muted-foreground">Accès réservé aux comptes Nova Store.</span>}
        </div>
        <div className="sidebar-bottom">
          <span className="nova-square">N</span>
          <div><strong>L’univers Nova</strong><span>Ensemble, à votre service.</span></div>
        </div>
      </aside>
      {mobile && <Button variant="ghost" aria-label="Fermer le menu" className="menu-close" onClick={() => setMobile(false)}><X /></Button>}
      <div className="main-column">
        <header className="topbar">
          <div className="flex min-w-0 items-center gap-3">
            <Button variant="ghost" size="icon" className="mobile-menu" aria-label="Ouvrir le menu" onClick={() => setMobile(true)}><Menu /></Button>
            <span className="hidden text-muted-foreground sm:inline">Nova Onboard</span>
            <ChevronRight size={13} className="hidden text-muted-foreground sm:inline" />
            <strong className="truncate">{currentLabel}</strong>
          </div>
          <div className="topbar-status">
            {role === 'super_admin' && <Link to="/administration" className="admin-header-link"><ShieldCheck size={15} />Administration</Link>}
            {user ? (
              <>
                <span className="avatar" aria-hidden="true">{user.email?.slice(0, 1).toUpperCase() ?? 'N'}</span>
                <Button variant="ghost" size="icon" aria-label="Se déconnecter" title="Se déconnecter" onClick={() => void signOut()}><LogOut size={17} /></Button>
              </>
            ) : <><span className="status-dot" /> Votre nouveau départ <span className="avatar">N</span></>}
          </div>
        </header>
        {children}
        <footer className="app-footer">
          <span>© {new Date().getFullYear()} Nova · L’excellence commence par l’accueil.</span>
          <span>{completed.length} / {topics.length} thèmes lus</span>
        </footer>
      </div>
    </div>
  );
}
