import { useState } from 'react';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import Modal from './Modal';
import StateView from './StateView';
import useAsync from '../hooks/useAsync';
import { api } from '../api/client';
import { useAuth } from '../auth';

export default function SolutionPanel({ intervention, onClose, onChanged }) {
  const { user, isAdmin } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api.interventions.solutions(intervention.id), [intervention.id]);
  const [f, setF] = useState({ probleme: '', solution: '', tags: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const add = async (e) => {
    e.preventDefault();
    try {
      await api.interventions.addSolution(intervention.id, f);
      setF({ probleme: '', solution: '', tags: '' });
      toast.success('Solution enregistrée');
      reload(); onChanged?.();
    } catch (err) { toast.error(err.message); }
  };

  const remove = async (id) => {
    if (!window.confirm('Supprimer cette solution ?')) return;
    try { await api.solutions.remove(id); reload(); onChanged?.(); }
    catch (err) { toast.error(err.message); }
  };

  return (
    <Modal title={`Solutions — ${intervention.client}`} onClose={onClose} width={720}>
      <p className="muted small">{intervention.objet}</p>

      <StateView loading={loading} error={error} empty={data?.length === 0} emptyText="Aucune solution pour l'instant.">
        <div className="solution-list">
          {data?.map((s) => (
            <article key={s.id} className="solution">
              {(isAdmin || s.userId === user.id) && (
                <button className="icon-btn danger" onClick={() => remove(s.id)} title="Supprimer"><Trash2 size={15} /></button>
              )}
              {s.auteur && <div className="muted small">Par {s.auteur} · {new Date(s.createdAt).toLocaleDateString('fr-FR')}</div>}
              {s.probleme && <p><b>Problème :</b> {s.probleme}</p>}
              <p className="pre"><b>Solution :</b> {s.solution}</p>
              {s.tags && <div className="tags">{s.tags.split(/[;,]/).map((t) => t.trim() && <span key={t}>{t.trim()}</span>)}</div>}
            </article>
          ))}
        </div>
      </StateView>

      <form className="form boxed" onSubmit={add}>
        <label>Problème<textarea rows={2} value={f.probleme} onChange={set('probleme')} /></label>
        <label>Solution *<textarea rows={4} required value={f.solution} onChange={set('solution')} /></label>
        <label>Tags (séparés par ;)<input value={f.tags} onChange={set('tags')} placeholder="SQL;Sage BI;Licence" /></label>
        <footer className="form-actions">
          <button className="btn btn-primary">Ajouter la solution</button>
        </footer>
      </form>
    </Modal>
  );
}
