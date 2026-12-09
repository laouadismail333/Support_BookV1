import { useCallback, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Trash2, Plus, Wrench } from 'lucide-react';
import useAsync from '../hooks/useAsync';
import { api } from '../api/client';
import { TYPES, STATUTS, STATUT_COLORS, fmtDate, fmtH, typeLabel } from '../constants';
import PageHeader from '../components/PageHeader';
import StateView from '../components/StateView';
import InterventionForm from '../components/InterventionForm';
import SolutionPanel from '../components/SolutionPanel';
import TimerButton from '../components/TimerButton';
import { useAuth } from '../auth';
import { useOnTimerChange } from '../timer';

export default function Interventions() {
  const { data: rows, loading, error, reload } = useAsync(() => api.interventions.list(), []);
  const { data: clients, reload: reloadClients } = useAsync(() => api.clients.list(), []);

  const [tab, setTab] = useState('Intervention');
  const [q, setQ] = useState('');
  const [clientId, setClientId] = useState('');
  const [statut, setStatut] = useState('');
  const [editing, setEditing] = useState(null);     // null | {} (nouveau) | intervention
  const [solutionsFor, setSolutionsFor] = useState(null);
  const [scope, setScope] = useState('team');     // team | mine
  const { user, isAdmin } = useAuth();
  const canEdit = (r) => isAdmin || r.userId === user.id;

  // Le chronomètre ajoute des heures : on recharge la liste quand il s'arrête
  useOnTimerChange(useCallback(() => reload(), [reload]));

  const counts = useMemo(() => {
    const c = {};
    rows?.forEach((r) => { if (scope === 'team' || r.userId === user.id) c[r.type] = (c[r.type] || 0) + 1; });
    return c;
  }, [rows, scope, user.id]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (rows || []).filter((r) =>
      r.type === tab &&
      (scope === 'team' || r.userId === user.id) &&
      (!clientId || r.clientId === Number(clientId)) &&
      (!statut || r.statut === statut) &&
      (!s || `${r.client} ${r.objet} ${r.contact || ''} ${r.consultant || ''}`.toLowerCase().includes(s)));
  }, [rows, tab, q, clientId, statut, scope, user.id]);

  const totalHeures = filtered.reduce((a, r) => a + Number(r.heures || 0), 0);
  const totalJours = filtered.reduce((a, r) => a + Number(r.jours || 0), 0);

  const changeStatut = async (r, value) => {
    try { await api.interventions.setStatut(r.id, value); toast.success('Statut mis à jour'); reload(); }
    catch (e) { toast.error(e.message); }
  };

  const remove = async (r) => {
    if (!window.confirm(`Supprimer « ${r.objet} » ?`)) return;
    try { await api.interventions.remove(r.id); toast.success('Supprimé'); reload(); }
    catch (e) { toast.error(e.message); }
  };

  const onSaved = () => { setEditing(null); reload(); reloadClients(); };

  return (
    <div className="page">
      <PageHeader title="Interventions" subtitle="Installations, support et développement" icon={Wrench}>
        <button className="btn btn-primary" onClick={() => setEditing({})}><Plus size={16} /> {typeLabel(tab)}</button>
      </PageHeader>

      <div className="toolbar">
        <div className="tabs">
          {TYPES.map((t) => (
            <button key={t.value} className={`tab${tab === t.value ? ' active' : ''}`} onClick={() => setTab(t.value)}>
              {t.label} <span className="count">{counts[t.value] || 0}</span>
            </button>
          ))}
        </div>
        <div className="tabs">
          <button className={`tab${scope === 'team' ? ' active' : ''}`} onClick={() => setScope('team')}>Équipe</button>
          <button className={`tab${scope === 'mine' ? ' active' : ''}`} onClick={() => setScope('mine')}>Mes interventions</button>
        </div>
        <input className="search" placeholder="Filtrer (client, objet, contact, consultant)…" value={q} onChange={(e) => setQ(e.target.value)} />
        <select value={clientId} onChange={(e) => setClientId(e.target.value)}>
          <option value="">Tous les clients</option>
          {clients?.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
        </select>
        <select value={statut} onChange={(e) => setStatut(e.target.value)}>
          <option value="">Tous les statuts</option>
          {STATUTS.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      <div className="card no-pad">
        <StateView loading={loading} error={error} onRetry={reload} empty={filtered.length === 0} emptyText="Aucune ligne.">
          <table className="table">
            <thead>
              <tr><th>Date</th><th>Client</th><th>Objet</th><th>Contact</th><th>Consultant</th><th>Statut</th><th className="num">Jours</th><th className="num">Heures</th><th /></tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td className="nowrap">{fmtDate(r.dateDebut)}{r.dateFin && <div className="muted small">→ {fmtDate(r.dateFin)}</div>}</td>
                  <td><b>{r.client}</b></td>
                  <td className="objet">{r.objet}</td>
                  <td className="muted">{r.contact}</td>
                  <td className="muted nowrap">{r.consultant}</td>
                  <td>
                    <select className="status-select" value={r.statut} disabled={!canEdit(r)} onChange={(e) => changeStatut(r, e.target.value)}
                            style={{ color: STATUT_COLORS[r.statut], background: `${STATUT_COLORS[r.statut]}1a` }}>
                      {STATUTS.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="num">{Number(r.jours)}</td>
                  <td className="num">{fmtH(r.heures)}</td>
                  <td className="actions">
                    <button className="btn btn-light btn-sm" onClick={() => setSolutionsFor(r)}>
                      → Solution{r.nbSolutions > 0 && <span className="count">{r.nbSolutions}</span>}
                    </button>
                    {canEdit(r) && (
                      <>
                        <TimerButton interventionId={r.id} />
                        <button className="icon-btn" title="Modifier" onClick={() => setEditing(r)}><Pencil size={15} /></button>
                        <button className="icon-btn danger" title="Supprimer" onClick={() => remove(r)}><Trash2 size={15} /></button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={6} className="right">Total ({filtered.length} lignes)</td>
                <td className="num"><b>{totalJours}</b></td>
                <td className="num"><b>{totalHeures} h</b></td>
                <td />
              </tr>
            </tfoot>
          </table>
        </StateView>
      </div>

      {editing && (
        <InterventionForm initial={editing.id ? editing : null} defaultType={tab} clients={clients || []}
                          onClose={() => setEditing(null)} onSaved={onSaved} />
      )}
      {solutionsFor && (
        <SolutionPanel intervention={solutionsFor} onClose={() => setSolutionsFor(null)} onChanged={reload} />
      )}
    </div>
  );
}
