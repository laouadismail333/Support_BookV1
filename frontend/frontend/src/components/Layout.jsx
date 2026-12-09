import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, CalendarDays, Wrench, BookOpen, GraduationCap, Building2, FileBarChart, Users as UsersIcon,
  Menu, Search, Layers, ChevronDown, KeyRound, LogOut, Square, X,
} from 'lucide-react';
import { useAuth } from '../auth';
import { useTimer, fmtChrono } from '../timer';
import ChangePasswordModal from './ChangePasswordModal';

const LINKS = [
  { to: '/', label: 'Tableau de bord', icon: LayoutDashboard, end: true },
  { to: '/planning', label: 'Planning', icon: CalendarDays },
  { to: '/interventions', label: 'Interventions', icon: Wrench },
  { to: '/clients', label: 'Clients', icon: Building2 },
  { to: '/solutions', label: 'Base de connaissance', icon: BookOpen },
  { to: '/rapport', label: "Rapport d'activité", icon: FileBarChart },
  { to: '/formation', label: 'Formation', icon: GraduationCap },
];

const initiales = (nom = '') => nom.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('');

function TimerBar() {
  const { timer, elapsed, stop, cancel } = useTimer();
  if (!timer) return null;
  return (
    <div className="timer-bar" title={timer.libelle}>
      <span className="pulse" />
      <span className="timer-label">{timer.libelle}</span>
      <b className="timer-time">{fmtChrono(elapsed)}</b>
      <button className="icon-btn" title="Arrêter et enregistrer le temps" onClick={stop}><Square size={15} /></button>
      <button className="icon-btn" title="Annuler sans enregistrer" onClick={cancel}><X size={15} /></button>
    </div>
  );
}

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [menu, setMenu] = useState(false);
  const [pwd, setPwd] = useState(false);
  const [q, setQ] = useState('');
  const menuRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const search = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`/solutions?q=${encodeURIComponent(q.trim())}`);
  };

  const links = isAdmin ? [...LINKS, { to: '/utilisateurs', label: 'Utilisateurs', icon: UsersIcon }] : LINKS;
  const role = user.role === 'admin' ? 'Administrateur' : 'Consultant';

  return (
    <div className={`layout${collapsed ? ' collapsed' : ''}`}>
      <header className="topbar">
        <div className="brand"><Layers size={26} /> <span>SupportBook</span></div>
        <button className="icon-btn" onClick={() => setCollapsed(!collapsed)} aria-label="Menu"><Menu size={22} /></button>
        <form className="top-search" onSubmit={search}>
          <Search size={17} />
          <input placeholder="Rechercher une solution…" value={q} onChange={(e) => setQ(e.target.value)} />
        </form>

        <TimerBar />

        <div className="top-user" ref={menuRef}>
          <button className="user-btn" onClick={() => setMenu(!menu)}>
            <span className="avatar sm">{initiales(user.nom)}<i className="online" /></span>
            <span className="user-name">{user.nom}</span>
            <ChevronDown size={16} />
          </button>
          {menu && (
            <div className="user-menu">
              <div className="user-menu-head"><b>{user.nom}</b><small>{user.login} · {role}</small></div>
              <button onClick={() => { setMenu(false); setPwd(true); }}><KeyRound size={16} /> Changer le mot de passe</button>
              <button onClick={() => { logout(); navigate('/login'); }}><LogOut size={16} /> Se déconnecter</button>
            </div>
          )}
        </div>
      </header>

      <aside className="sidebar">
        <div className="profile">
          <span className="avatar">{initiales(user.nom)}<i className="online" /></span>
          <div>
            <b>{user.nom}</b>
            <small>{role}</small>
          </div>
        </div>
        <nav>
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <span>{label}</span> <Icon size={18} />
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="content">
        <Outlet />
      </main>

      {pwd && <ChangePasswordModal onClose={() => setPwd(false)} />}
    </div>
  );
}
