import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  PieChart, Pie, Cell,
} from 'recharts';
import { BarChart3, Bookmark, GraduationCap, Gem, Home, CalendarDays } from 'lucide-react';
import { api } from '../api/client';
import { fmtDate, typeLabel, categorie } from '../constants';
import PageHeader from '../components/PageHeader';
import Badge from '../components/Badge';
import './Dashboard.css';

const SERIES = [
  { key: 'intervention', label: 'Intervention', from: '#6a8fd8', to: '#1c2f66', dot: '#2d4a8f' },
  { key: 'support', label: 'Support', from: '#7cc4f7', to: '#1e63d6', dot: '#2f80ed' },
  { key: 'developpement', label: 'Développement', from: '#8fe3d6', to: '#12998e', dot: '#20b2a4' },
];
const STATUT = { 'Traité': '#12998e', 'En cours': '#2f80ed', 'En attente': '#f39c12' };

const fmtMois = (m) => new Date(`${m}-01`).toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '').toUpperCase();
const sum = (arr, k) => arr.reduce((a, x) => a + Number(x[k] || 0), 0);

function GradientCard({ variant, title, value, footer, icon: Icon }) {
  return (
    <div className={`g-card ${variant}`}>
      <div className="g-card-head"><span>{title}</span><Icon size={24} /></div>
      <strong>{value}</strong>
      <span className="g-card-foot">{footer}</span>
    </div>
  );
}

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Période sélectionnée → { from, to } (undefined = sans limite) */
const PERIODES = {
  month:     { label: 'Ce mois',          range: (n) => ({ from: iso(new Date(n.getFullYear(), n.getMonth(), 1)), to: iso(new Date(n.getFullYear(), n.getMonth() + 1, 0)) }) },
  lastMonth: { label: 'Mois dernier',     range: (n) => ({ from: iso(new Date(n.getFullYear(), n.getMonth() - 1, 1)), to: iso(new Date(n.getFullYear(), n.getMonth(), 0)) }) },
  year:      { label: 'Cette année',      range: (n) => ({ from: `${n.getFullYear()}-01-01`, to: `${n.getFullYear()}-12-31` }) },
  last12:    { label: '12 derniers mois', range: (n) => ({ from: iso(new Date(n.getFullYear(), n.getMonth() - 11, 1)), to: iso(n) }) },
  all:       { label: 'Tout',             range: () => ({}) },
};

function TodayCard({ rows }) {
  return (
    <section className="card span-12 today-card">
      <div className="card-title-row">
        <h3><CalendarDays size={17} /> Aujourd'hui</h3>
        <Link to="/planning" className="muted small">Ouvrir le planning →</Link>
      </div>
      {rows.length === 0 ? <p className="muted">Rien de planifié aujourd'hui.</p> : (
        <ul className="today-chips">
          {rows.map((t) => (
            <li key={t.id} className={t.statut === 'Fait' ? 'done' : t.statut === 'Annulé' ? 'cancelled' : ''}
                style={{ borderLeftColor: categorie(t.categorie).color }}>
              <span className="chip-time">{t.journeeEntiere ? 'Journée' : `${t.debut.slice(11, 16)} – ${t.fin.slice(11, 16)}`}</span>
              <b>{t.statut === 'Fait' && '✓ '}{t.titre}</b>
              {t.client && <span className="muted small">{t.client}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState(null);
  const [periode, setPeriode] = useState('year');
  const [scope, setScope] = useState('team');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.stats({ ...PERIODES[periode].range(new Date()), scope })
      .then((d) => { setS(d); setErr(null); })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [periode, scope]);

  const header = (
    <PageHeader title="Tableau de bord" icon={Home}>
      <div className="tabs compact">
        <button className={`tab${scope === 'team' ? ' active' : ''}`} onClick={() => setScope('team')}>Équipe</button>
        <button className={`tab${scope === 'mine' ? ' active' : ''}`} onClick={() => setScope('mine')}>Moi</button>
      </div>
      <select value={periode} onChange={(e) => setPeriode(e.target.value)}>
        {Object.entries(PERIODES).map(([k, p]) => <option key={k} value={k}>{p.label}</option>)}
      </select>
    </PageHeader>
  );

  if (err) return <div className="dashboard">{header}<div className="state error">Erreur : {err}</div></div>;
  if (!s) return <div className="dashboard">{header}<div className="state">Chargement…</div></div>;

  const { kpis, parType, parMois, parStatut, topClients, aTraiter, competences, formation, aujourdhui = [] } = s;
  const totalComp = sum(competences.parEtat, 'nb');
  const acquis = sum(competences.parEtat.filter((x) => x.etat === 'Vu' || x.etat === 'Maîtrisé'), 'nb');
  const pctComp = totalComp ? Math.round((acquis * 100) / totalComp) : 0;
  const tauxTraite = kpis.total ? Math.round((kpis.traites * 100) / kpis.total) : 0;
  const nbType = (t) => parType.find((x) => x.type === t)?.nb ?? 0;
  const totalStatut = sum(parStatut, 'nb');
  const maxClient = Math.max(1, ...topClients.map((c) => Number(c.jours)));

  return (
    <div className={`dashboard${loading ? ' is-loading' : ''}`}>
      {header}

      <div className="d-grid today-row"><TodayCard rows={aujourdhui} /></div>

      {/* ---------- Cartes dégradées ---------- */}
      <div className="g-grid">
        <GradientCard variant="danger" icon={BarChart3} title="Dossiers" value={kpis.total}
                      footer={`${tauxTraite} % traités · ${kpis.enCours} en cours`} />
        <GradientCard variant="info" icon={Bookmark} title="Jours travaillés" value={Number(kpis.jours)}
                      footer={`${Number(kpis.heures)} h saisies · ${kpis.clients} clients`} />
        <GradientCard variant="success" icon={Gem} title="Compétences acquises" value={`${pctComp} %`}
                      footer={`${acquis} / ${totalComp} sujets vus`} />
        <GradientCard variant="primary" icon={GraduationCap} title="Heures de formation" value={`${sum(formation, 'heures')} h`}
                      footer={`${sum(formation, 'seances')} séances`} />
      </div>

      <div className="d-grid">
        {/* ---------- Activité par mois ---------- */}
        <section className="card span-7">
          <div className="card-title-row">
            <h3>Activité par mois (jours)</h3>
            <div className="legend">
              {SERIES.map((x) => <span key={x.key}><i style={{ background: x.dot }} />{x.label} ({nbType(x.label === 'Développement' ? 'Developpement' : x.label)})</span>)}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={parMois} barGap={4} barCategoryGap="30%" margin={{ top: 10, right: 0, left: -24, bottom: 0 }}>
              <defs>
                {SERIES.map((x) => (
                  <linearGradient key={x.key} id={`g-${x.key}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={x.to} /><stop offset="100%" stopColor={x.from} />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid vertical={false} stroke="#ebedf2" />
              <XAxis dataKey="mois" tickFormatter={fmtMois} tickLine={false} axisLine={false} tick={{ fill: '#9c9fa6', fontSize: 12 }} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#9c9fa6', fontSize: 12 }} />
              <Tooltip labelFormatter={fmtMois} cursor={{ fill: '#eef4fc' }} />
              {SERIES.map((x) => (
                <Bar key={x.key} dataKey={x.key} name={x.label} fill={`url(#g-${x.key})`} barSize={8} radius={[10, 10, 0, 0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </section>

        {/* ---------- Statuts ---------- */}
        <section className="card span-5">
          <h3>Répartition par statut</h3>
          <ResponsiveContainer width="100%" height={210}>
            <PieChart>
              <Pie data={parStatut} dataKey="nb" nameKey="statut" innerRadius={58} outerRadius={95} startAngle={90} endAngle={-270} stroke="none">
                {parStatut.map((x) => <Cell key={x.statut} fill={STATUT[x.statut]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <ul className="legend-list">
            {parStatut.map((x) => (
              <li key={x.statut}>
                <span><i style={{ background: STATUT[x.statut] }} />{x.statut}</span>
                <span>{totalStatut ? Math.round((x.nb * 100) / totalStatut) : 0} %</span>
              </li>
            ))}
          </ul>
        </section>

        {/* ---------- Top clients ---------- */}
        <section className="card span-5">
          <h3>Top clients</h3>
          <ul className="bars">
            {topClients.map((c) => (
              <li key={c.client}>
                <div className="bars-label"><b>{c.client}</b><span className="muted">{Number(c.jours)} j · {c.nb} dossiers</span></div>
                <div className="bar-track"><div style={{ width: `${(Number(c.jours) * 100) / maxClient}%` }} /></div>
              </li>
            ))}
          </ul>
        </section>

        {/* ---------- Compétences par domaine ---------- */}
        <section className="card span-7">
          <div className="card-title-row">
            <h3>Suivi des compétences</h3>
            <span className="muted">{pctComp} % acquis</span>
          </div>
          <div className="progress big"><div style={{ width: `${pctComp}%` }} /></div>
          <ResponsiveContainer width="100%" height={Math.max(220, competences.parDomaine.length * 30)}>
            <BarChart data={competences.parDomaine} layout="vertical" barSize={10} margin={{ top: 12, right: 10, left: 10, bottom: 0 }}>
              <defs>
                <linearGradient id="g-acquis" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#84d9d2" /><stop offset="100%" stopColor="#07cdae" /></linearGradient>
              </defs>
              <XAxis type="number" hide allowDecimals={false} />
              <YAxis type="category" dataKey="domaine" width={160} tickLine={false} axisLine={false} tick={{ fill: '#6c7293', fontSize: 12 }} />
              <Tooltip cursor={{ fill: '#eef4fc' }} />
              <Bar dataKey="acquis" name="Acquis" stackId="c" fill="url(#g-acquis)" />
              <Bar dataKey="restant" name="À voir" stackId="c" fill="#e2ecfb" radius={[0, 8, 8, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </section>

        {/* ---------- À traiter ---------- */}
        <section className="card span-12 no-pad">
          <h3 className="pad-title">À traiter</h3>
          {aTraiter.length === 0 ? <p className="state">Rien en attente.</p> : (
            <table className="table">
              <thead><tr><th>Date</th><th>Type</th><th>Client</th><th>Objet</th><th>Consultant</th><th>Statut</th></tr></thead>
              <tbody>
                {aTraiter.map((x) => (
                  <tr key={x.id}>
                    <td className="nowrap">{fmtDate(x.dateDebut)}</td>
                    <td>{typeLabel(x.type)}</td>
                    <td><b>{x.client}</b></td>
                    <td className="objet">{x.objet}</td>
                    <td className="muted">{x.consultant}</td>
                    <td><Badge label={x.statut} color={STATUT[x.statut]} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </div>
  );
}
