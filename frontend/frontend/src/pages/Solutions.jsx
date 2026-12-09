import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Trash2, BookOpen } from 'lucide-react';
import useAsync from '../hooks/useAsync';
import { api } from '../api/client';
import { typeLabel } from '../constants';
import { useAuth } from '../auth';
import PageHeader from '../components/PageHeader';
import StateView from '../components/StateView';

export default function Solutions() {
  const { user, isAdmin } = useAuth();
  const [params] = useSearchParams();
  const [input, setInput] = useState(params.get('q') || '');
  const [q, setQ] = useState(params.get('q') || '');

  // Recherche lancée depuis la barre du haut
  useEffect(() => { const v = params.get('q') || ''; setInput(v); setQ(v); }, [params]);

  // Recherche différée (300 ms) pour ne pas appeler l'API à chaque frappe
  useEffect(() => {
    const t = setTimeout(() => setQ(input.trim()), 300);
    return () => clearTimeout(t);
  }, [input]);

  const { data, loading, error, reload } = useAsync(() => api.solutions.list({ q: q || undefined }), [q]);

  const remove = async (id) => {
    if (!window.confirm('Supprimer cette solution ?')) return;
    try { await api.solutions.remove(id); reload(); } catch (e) { toast.error(e.message); }
  };

  return (
    <div className="page">
      <PageHeader title="Base de connaissance" subtitle="Toutes les solutions techniques enregistrées depuis les interventions" icon={BookOpen} />

      <input className="search wide" autoFocus placeholder="Rechercher : erreur, client, tag (ex : FILESTREAM, licence)…"
             value={input} onChange={(e) => setInput(e.target.value)} />

      <StateView loading={loading} error={error} onRetry={reload} empty={data?.length === 0}
                 emptyText={q ? 'Aucun résultat.' : 'Aucune solution. Ajoutez-en depuis « → Solution » dans Interventions.'}>
        <div className="kb-grid">
          {data?.map((s) => (
            <article key={s.id} className="card solution">
              {(isAdmin || s.userId === user.id) && (
                <button className="icon-btn danger" onClick={() => remove(s.id)} title="Supprimer"><Trash2 size={15} /></button>
              )}
              <div className="muted small">{typeLabel(s.type)} · <b>{s.client}</b>{s.auteur && ` · par ${s.auteur}`}</div>
              <h4>{s.objet}</h4>
              {s.probleme && <p><b>Problème :</b> {s.probleme}</p>}
              <p className="pre"><b>Solution :</b> {s.solution}</p>
              {s.tags && <div className="tags">{s.tags.split(/[;,]/).map((t) => t.trim() && <span key={t}>{t.trim()}</span>)}</div>}
            </article>
          ))}
        </div>
      </StateView>
    </div>
  );
}
