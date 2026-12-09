import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Pencil, Trash2, Plus, Building2, Search } from 'lucide-react';
import useAsync from '../hooks/useAsync';
import { api } from '../api/client';
import { fmtDate } from '../constants';
import PageHeader from '../components/PageHeader';
import StateView from '../components/StateView';
import Modal from '../components/Modal';
import { useAuth } from '../auth';

export default function Clients() {
  const { data, loading, error, reload } = useAsync(() => api.clients.list(), []);
  const [editing, setEditing] = useState(null); // null | { id?, nom }
  const [q, setQ] = useState('');
  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const rows = (data || []).filter((c) => c.nom.toLowerCase().includes(q.trim().toLowerCase()));

  const save = async (e) => {
    e.preventDefault();
    try {
      editing.id ? await api.clients.update(editing.id, { nom: editing.nom })
                 : await api.clients.create({ nom: editing.nom });
      toast.success('Enregistré'); setEditing(null); reload();
    } catch (err) { toast.error(err.message); }
  };

  const remove = async (c) => {
    if (!window.confirm(`Supprimer le client « ${c.nom} » ?`)) return;
    try { await api.clients.remove(c.id); toast.success('Supprimé'); reload(); }
    catch (err) { toast.error(err.message); }
  };

  return (
    <div className="page">
      <PageHeader title="Clients" subtitle={data ? `${data.length} clients` : ''} icon={Building2}>
        <button className="btn btn-primary" onClick={() => setEditing({ nom: '' })}><Plus size={16} /> Client</button>
      </PageHeader>

      <div className="toolbar">
        <input className="search" placeholder="Rechercher un client…" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="muted small"><Search size={13} /> Cliquez sur un client pour ouvrir sa fiche technique</span>
      </div>

      <div className="card no-pad">
        <StateView loading={loading} error={error} onRetry={reload} empty={rows.length === 0}>
          <table className="table">
            <thead>
              <tr><th>Client</th><th className="num">Dossiers</th><th className="num">Jours</th><th className="num">Heures</th><th>Dernière intervention</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id} className="clickable" onClick={() => navigate(`/clients/${c.id}`)}>
                  <td><Link to={`/clients/${c.id}`} onClick={(e) => e.stopPropagation()}><b>{c.nom}</b></Link></td>
                  <td className="num">{c.nbInterventions}</td>
                  <td className="num">{Number(c.totalJours)}</td>
                  <td className="num">{Number(c.totalHeures)} h</td>
                  <td className="muted">{fmtDate(c.derniereIntervention) || '—'}</td>
                  <td className="actions" onClick={(e) => e.stopPropagation()}>
                    <button className="icon-btn" title="Renommer" onClick={() => setEditing({ id: c.id, nom: c.nom })}><Pencil size={15} /></button>
                    {isAdmin && <button className="icon-btn danger" title="Supprimer" onClick={() => remove(c)}><Trash2 size={15} /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </StateView>
      </div>

      {editing && (
        <Modal title={editing.id ? 'Renommer le client' : 'Nouveau client'} onClose={() => setEditing(null)} width={420}>
          <form className="form" onSubmit={save}>
            <label>Nom *<input autoFocus required value={editing.nom} onChange={(e) => setEditing({ ...editing, nom: e.target.value })} /></label>
            <footer className="form-actions">
              <button type="button" className="btn btn-light" onClick={() => setEditing(null)}>Annuler</button>
              <button className="btn btn-primary">Enregistrer</button>
            </footer>
          </form>
        </Modal>
      )}
    </div>
  );
}
