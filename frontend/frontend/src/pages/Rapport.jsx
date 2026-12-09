import { useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { FileBarChart, FileSpreadsheet, Printer } from 'lucide-react';
import useAsync from '../hooks/useAsync';
import { api } from '../api/client';
import { useAuth } from '../auth';
import { TYPES, STATUT_COLORS, fmtDate, fmtH, typeLabel } from '../constants';
import PageHeader from '../components/PageHeader';
import StateView from '../components/StateView';
import Badge from '../components/Badge';

const pad = (n) => String(n).padStart(2, '0');
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };
/** 'AAAA-MM' → { from, to } (premier / dernier jour du mois) */
const monthRange = (m) => {
  const [y, mo] = m.split('-').map(Number);
  return { from: `${m}-01`, to: `${m}-${pad(new Date(y, mo, 0).getDate())}` };
};

export default function Rapport() {
  const { user, isAdmin } = useAuth();
  const [mode, setMode] = useState('mois');
  const [mois, setMois] = useState(thisMonth());
  const [range, setRange] = useState(monthRange(thisMonth()));
  const [clientId, setClientId] = useState('');
  const [consultant, setConsultant] = useState('');   // '' = tous, sinon id utilisateur
  const [type, setType] = useState('');
  const [busy, setBusy] = useState(false);

  const { data: clients } = useAsync(() => api.clients.list(), []);
  const { data: users } = useAsync(() => (isAdmin ? api.users.list() : Promise.resolve([])), [isAdmin]);

  const periode = mode === 'mois' ? monthRange(mois) : range;
  const params = useMemo(() => ({
    ...periode,
    ...(clientId && { clientId }),
    ...(consultant && { userId: consultant }),
    ...(type && { type }),
  }), [periode.from, periode.to, clientId, consultant, type]);   // eslint-disable-line react-hooks/exhaustive-deps

  const valid = periode.from && periode.to && periode.to >= periode.from;
  const { data, loading, error, reload } = useAsync(
    () => (valid ? api.reports.activite(params) : Promise.resolve(null)), [JSON.stringify(params)]);

  const excel = async () => {
    setBusy(true);
    try { await api.reports.downloadXlsx(params); } catch (e) { toast.error(e.message); } finally { setBusy(false); }
  };
  const imprimer = () => window.open(`/rapport/imprimer?${new URLSearchParams(params)}`, '_blank');

  return (
    <div className="page">
      <PageHeader title="Rapport d'activité" subtitle="Interventions, jours et heures sur une période — export Excel ou PDF" icon={FileBarChart}>
        <button className="btn btn-light" disabled={!data || busy} onClick={excel}><FileSpreadsheet size={16} /> Excel</button>
        <button className="btn btn-primary" disabled={!data} onClick={imprimer}><Printer size={16} /> PDF / Imprimer</button>
      </PageHeader>

      <div className="card report-filters">
        <div className="tabs">
          <button className={`tab${mode === 'mois' ? ' active' : ''}`} onClick={() => setMode('mois')}>Mois</button>
          <button className={`tab${mode === 'periode' ? ' active' : ''}`} onClick={() => setMode('periode')}>Période</button>
        </div>
        <div className="filters-row">
          {mode === 'mois' ? (
            <label>Mois<input type="month" value={mois} onChange={(e) => setMois(e.target.value)} /></label>
          ) : (
            <>
              <label>Du<input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></label>
              <label>Au<input type="date" min={range.from} value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></label>
            </>
          )}
          <label>Client
            <select value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="">Tous les clients</option>
              {clients?.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
            </select>
          </label>
          <label>Consultant
            <select value={consultant} onChange={(e) => setConsultant(e.target.value)}>
              <option value="">Toute l'équipe</option>
              {isAdmin ? users?.map((u) => <option key={u.id} value={u.id}>{u.nom}</option>)
                       : <option value={user.id}>Moi ({user.nom})</option>}
            </select>
          </label>
          <label>Type
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Tous</option>
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
        </div>
      </div>

      <StateView loading={loading} error={error} onRetry={reload}>
        {data && (
          <>
            <div className="report-kpis">
              <div className="stat"><strong>{data.totaux.lignes}</strong><span>Dossiers</span></div>
              <div className="stat"><strong>{data.totaux.jours}</strong><span>Jours</span></div>
              <div className="stat"><strong>{data.totaux.heures} h</strong><span>Heures saisies</span></div>
              <div className="stat"><strong>{data.parClient.length}</strong><span>Clients</span></div>
            </div>

            <div className="report-split">
              {[['Par client', data.parClient, 'client'], ['Par type', data.parType, 'type'], ['Par consultant', data.parConsultant, 'consultant']].map(([titre, rows, key]) => (
                <section className="card no-pad" key={titre}>
                  <h3 className="pad-title">{titre}</h3>
                  <table className="table compact">
                    <thead><tr><th /><th className="num">Dossiers</th><th className="num">Jours</th><th className="num">Heures</th></tr></thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r[key]}><td><b>{key === 'type' ? typeLabel(r[key]) : r[key]}</b></td>
                          <td className="num">{r.nb}</td><td className="num">{Number(r.jours)}</td><td className="num">{Number(r.heures)} h</td></tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              ))}
            </div>

            <section className="card no-pad">
              <h3 className="pad-title">Détail ({data.lignes.length})</h3>
              {data.lignes.length === 0 ? <p className="state">Aucune intervention sur cette période.</p> : (
                <table className="table">
                  <thead><tr><th>Date</th><th>Type</th><th>Client</th><th>Consultant</th><th>Objet</th><th>Statut</th><th className="num">Jours</th><th className="num">Heures</th></tr></thead>
                  <tbody>
                    {data.lignes.map((l, i) => (
                      <tr key={i}>
                        <td className="nowrap">{fmtDate(l.dateDebut)}{l.dateFin && <div className="muted small">→ {fmtDate(l.dateFin)}</div>}</td>
                        <td>{typeLabel(l.type)}</td>
                        <td><b>{l.client}</b></td>
                        <td className="muted">{l.consultant}</td>
                        <td className="objet">{l.objet}</td>
                        <td><Badge label={l.statut} color={STATUT_COLORS[l.statut]} /></td>
                        <td className="num">{Number(l.jours)}</td>
                        <td className="num">{fmtH(l.heures)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot><tr><td colSpan={6} className="right">Total</td><td className="num"><b>{data.totaux.jours}</b></td><td className="num"><b>{data.totaux.heures} h</b></td></tr></tfoot>
                </table>
              )}
            </section>
          </>
        )}
      </StateView>
    </div>
  );
}
