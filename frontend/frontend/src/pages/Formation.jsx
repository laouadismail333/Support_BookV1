import { useState } from 'react';
import toast from 'react-hot-toast';
import { Pencil, Trash2, Plus, GraduationCap } from 'lucide-react';
import useAsync from '../hooks/useAsync';
import { api } from '../api/client';
import { ETATS, ETAT_COLORS, fmtDate, fmtH, today } from '../constants';
import PageHeader from '../components/PageHeader';
import StateView from '../components/StateView';
import Modal from '../components/Modal';

/* ================= Suivi des compétences ================= */
function Competences() {
  const list = useAsync(() => api.competences.list(), []);
  const sum = useAsync(() => api.competences.summary(), []);
  const plan = useAsync(() => api.plan.get(), []);
  const [editing, setEditing] = useState(null);
  const [editPlan, setEditPlan] = useState(null);

  const refresh = () => { list.reload(); sum.reload(); };

  const setEtat = async (c, etat) => {
    try { await api.competences.setEtat(c.id, etat); refresh(); } catch (e) { toast.error(e.message); }
  };
  const remove = async (c) => {
    if (!window.confirm(`Supprimer « ${c.sujet} » ?`)) return;
    try { await api.competences.remove(c.id); refresh(); } catch (e) { toast.error(e.message); }
  };
  const save = async (e) => {
    e.preventDefault();
    try {
      const { id, domaine, sujet, etat, commentaire } = editing;
      id ? await api.competences.update(id, { domaine, sujet, etat, commentaire })
         : await api.competences.create({ domaine, sujet, etat, commentaire });
      toast.success('Enregistré'); setEditing(null); refresh();
    } catch (err) { toast.error(err.message); }
  };
  const savePlan = async (e) => {
    e.preventDefault();
    try { await api.plan.save(editPlan); setEditPlan(null); plan.reload(); toast.success('Plan mis à jour'); }
    catch (err) { toast.error(err.message); }
  };

  const s = sum.data;
  const p = plan.data;
  const domaines = [...new Set((list.data || []).map((c) => c.domaine))];
  const set = (k) => (e) => setEditing({ ...editing, [k]: e.target.value });

  return (
    <>
      <div className="section-actions">
        <button className="btn btn-primary" onClick={() => setEditing({ domaine: '', sujet: '', etat: 'À voir', commentaire: '' })}>
          <Plus size={16} /> Sujet
        </button>
      </div>

      {s && (
        <div className="stat-row">
          {[['Sujets au total', s.total], ['À voir', s.aVoir], ['En cours', s.enCours], ['Vu', s.vu], ['Maîtrisé', s.maitrise]].map(([l, v]) => (
            <div key={l} className="stat"><strong>{v}</strong><span>{l}</span></div>
          ))}
        </div>
      )}

      <div className="card plan">
        <div className="plan-head">
          <span>
            Formateur : <b>{p?.formateur || '—'}</b> · Consultant formé : <b>{p?.consultant || '—'}</b> · Responsable : <b>{p?.responsable || '—'}</b>
          </span>
          <button className="icon-btn" title="Modifier" onClick={() => setEditPlan({ formateur: p?.formateur || '', consultant: p?.consultant || '', responsable: p?.responsable || '' })}>
            <Pencil size={15} />
          </button>
        </div>
        <div className="progress"><div style={{ width: `${s?.pctAcquis || 0}%` }} /></div>
        <span className="muted small">{s?.pctAcquis || 0} % acquis</span>
      </div>

      <div className="card no-pad">
        <StateView loading={list.loading} error={list.error} onRetry={list.reload} empty={list.data?.length === 0}>
          <table className="table">
            <thead><tr><th>Domaine</th><th>Sujet / compétence</th><th>État</th><th>Commentaires / prochaines étapes</th><th /></tr></thead>
            <tbody>
              {list.data?.map((c, i) => (
                <tr key={c.id}>
                  <td><b>{i === 0 || list.data[i - 1].domaine !== c.domaine ? c.domaine : ''}</b></td>
                  <td>{c.sujet}</td>
                  <td>
                    <select className="status-select" value={c.etat} onChange={(e) => setEtat(c, e.target.value)}
                            style={{ color: ETAT_COLORS[c.etat], background: `${ETAT_COLORS[c.etat]}1a` }}>
                      {ETATS.map((x) => <option key={x}>{x}</option>)}
                    </select>
                  </td>
                  <td className="muted small">{c.commentaire}</td>
                  <td className="actions">
                    <button className="icon-btn" onClick={() => setEditing({ ...c, commentaire: c.commentaire || '' })}><Pencil size={15} /></button>
                    <button className="icon-btn danger" onClick={() => remove(c)}><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </StateView>
      </div>

      {editing && (
        <Modal title={editing.id ? 'Modifier le sujet' : 'Nouveau sujet'} onClose={() => setEditing(null)}>
          <form className="form" onSubmit={save}>
            <div className="row">
              <label>Domaine *
                <input list="domaines" required value={editing.domaine} onChange={set('domaine')} />
                <datalist id="domaines">{domaines.map((d) => <option key={d} value={d} />)}</datalist>
              </label>
              <label>État
                <select value={editing.etat} onChange={set('etat')}>{ETATS.map((x) => <option key={x}>{x}</option>)}</select>
              </label>
            </div>
            <label>Sujet / compétence *<textarea required rows={2} value={editing.sujet} onChange={set('sujet')} /></label>
            <label>Commentaires / prochaines étapes<textarea rows={3} value={editing.commentaire} onChange={set('commentaire')} /></label>
            <footer className="form-actions">
              <button type="button" className="btn btn-light" onClick={() => setEditing(null)}>Annuler</button>
              <button className="btn btn-primary">Enregistrer</button>
            </footer>
          </form>
        </Modal>
      )}

      {editPlan && (
        <Modal title="Plan de formation" onClose={() => setEditPlan(null)} width={460}>
          <form className="form" onSubmit={savePlan}>
            {[['formateur', 'Formateur *', true], ['consultant', 'Consultant formé *', true], ['responsable', 'Responsable', false]].map(([k, l, req]) => (
              <label key={k}>{l}<input required={req} value={editPlan[k]} onChange={(e) => setEditPlan({ ...editPlan, [k]: e.target.value })} /></label>
            ))}
            <footer className="form-actions">
              <button type="button" className="btn btn-light" onClick={() => setEditPlan(null)}>Annuler</button>
              <button className="btn btn-primary">Enregistrer</button>
            </footer>
          </form>
        </Modal>
      )}
    </>
  );
}

/* ================= Journal des séances ================= */
const EMPTY_SEANCE = { dateSeance: today(), sujet: '', categorie: 'Formation / Interne', formateur: '', dureeHeures: '', details: '' };

function Seances() {
  const { data, loading, error, reload } = useAsync(() => api.seances.list(), []);
  const [editing, setEditing] = useState(null);
  const set = (k) => (e) => setEditing({ ...editing, [k]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    try {
      const { id, dateSeance, sujet, categorie, formateur, dureeHeures, details } = editing;
      const payload = { dateSeance, sujet, categorie, formateur, dureeHeures, details };
      id ? await api.seances.update(id, payload) : await api.seances.create(payload);
      toast.success('Enregistré'); setEditing(null); reload();
    } catch (err) { toast.error(err.message); }
  };
  const remove = async (s) => {
    if (!window.confirm('Supprimer cette séance ?')) return;
    try { await api.seances.remove(s.id); reload(); } catch (e) { toast.error(e.message); }
  };

  const rows = data?.data || [];
  const formateurs = [...new Set(rows.map((r) => r.formateur))];
  const categories = [...new Set(rows.map((r) => r.categorie))];

  return (
    <>
      <div className="section-actions">
        <button className="btn btn-primary" onClick={() => setEditing({ ...EMPTY_SEANCE })}><Plus size={16} /> Séance</button>
      </div>

      <div className="card no-pad">
        <StateView loading={loading} error={error} onRetry={reload} empty={rows.length === 0}>
          <table className="table">
            <thead><tr><th>Date</th><th>Sujet</th><th>Formateur</th><th className="num">Durée</th><th>Pourquoi / détails</th><th /></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td className="nowrap">{fmtDate(s.dateSeance)}</td>
                  <td>{s.sujet}<div className="muted small">{s.categorie}</div></td>
                  <td>{s.formateur}</td>
                  <td className="num">{fmtH(s.dureeHeures)}</td>
                  <td className="muted small details">{s.details}</td>
                  <td className="actions">
                    <button className="icon-btn" onClick={() => setEditing({ ...s, dureeHeures: s.dureeHeures ?? '', details: s.details || '' })}><Pencil size={15} /></button>
                    <button className="icon-btn danger" onClick={() => remove(s)}><Trash2 size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr><td colSpan={3} className="right">Total formation ({data?.total} séances)</td><td className="num"><b>{data?.totalHeures} h</b></td><td colSpan={2} /></tr>
            </tfoot>
          </table>
        </StateView>
      </div>

      {editing && (
        <Modal title={editing.id ? 'Modifier la séance' : 'Nouvelle séance'} onClose={() => setEditing(null)} width={620}>
          <form className="form" onSubmit={save}>
            <div className="row">
              <label>Date *<input type="date" required value={editing.dateSeance} onChange={set('dateSeance')} /></label>
              <label>Durée (h)<input type="number" min="0" step="0.25" value={editing.dureeHeures} onChange={set('dureeHeures')} /></label>
            </div>
            <label>Sujet *<input required value={editing.sujet} onChange={set('sujet')} /></label>
            <div className="row">
              <label>Formateur *
                <input list="formateurs" required value={editing.formateur} onChange={set('formateur')} />
                <datalist id="formateurs">{formateurs.map((x) => <option key={x} value={x} />)}</datalist>
              </label>
              <label>Catégorie
                <input list="categories" value={editing.categorie} onChange={set('categorie')} />
                <datalist id="categories">{categories.map((x) => <option key={x} value={x} />)}</datalist>
              </label>
            </div>
            <label>Pourquoi / détails<textarea rows={3} value={editing.details} onChange={set('details')} /></label>
            <footer className="form-actions">
              <button type="button" className="btn btn-light" onClick={() => setEditing(null)}>Annuler</button>
              <button className="btn btn-primary">Enregistrer</button>
            </footer>
          </form>
        </Modal>
      )}
    </>
  );
}

/* ================= Page ================= */
export default function Formation() {
  const [tab, setTab] = useState('competences');
  return (
    <div className="page">
      <PageHeader title="Formation" subtitle="Suivi des compétences et journal des séances" icon={GraduationCap} />
      <div className="tabs">
        <button className={`tab${tab === 'competences' ? ' active' : ''}`} onClick={() => setTab('competences')}>Suivi des compétences</button>
        <button className={`tab${tab === 'seances' ? ' active' : ''}`} onClick={() => setTab('seances')}>Journal des séances</button>
      </div>
      {tab === 'competences' ? <Competences /> : <Seances />}
    </div>
  );
}
