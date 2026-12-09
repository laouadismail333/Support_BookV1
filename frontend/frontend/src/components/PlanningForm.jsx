import { useState } from 'react';
import toast from 'react-hot-toast';
import { Trash2, ArrowRightCircle, CheckCircle2 } from 'lucide-react';
import Modal from './Modal';
import TimerButton from './TimerButton';
import { api } from '../api/client';
import { CATEGORIES_PLANNING, STATUTS_PLANNING, TYPES, addDays } from '../constants';

/** Convertit une tâche (API) ou une sélection du calendrier en champs de formulaire. */
function toForm(t) {
  const allDay = !!t.journeeEntiere;
  const dDebut = t.debut.slice(0, 10);
  const dFin = allDay ? addDays(t.fin.slice(0, 10), -1) : t.fin.slice(0, 10);
  return {
    titre: t.titre || '', categorie: t.categorie || 'Intervention', client: t.client || '',
    statut: t.statut || 'Planifié', notes: t.notes || '', journeeEntiere: allDay,
    dateDebut: dDebut, heureDebut: allDay ? '09:00' : t.debut.slice(11, 16),
    dateFin: dFin < dDebut ? dDebut : dFin, heureFin: allDay ? '10:00' : t.fin.slice(11, 16),
  };
}

export default function PlanningForm({ task, clients = [], onClose, onSaved }) {
  const isEdit = !!task.id;
  const [f, setF] = useState(() => toForm(task));
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const payload = () => ({
    titre: f.titre, categorie: f.categorie, client: f.client, statut: f.statut, notes: f.notes,
    journeeEntiere: f.journeeEntiere,
    debut: f.journeeEntiere ? `${f.dateDebut}T00:00` : `${f.dateDebut}T${f.heureDebut}`,
    fin:   f.journeeEntiere ? `${addDays(f.dateFin, 1)}T00:00` : `${f.dateFin}T${f.heureFin}`,
  });

  const run = async (fn, msg) => {
    setSaving(true);
    try { await fn(); toast.success(msg); onSaved(); }
    catch (e) { toast.error(e.message); }
    finally { setSaving(false); }
  };

  const submit = (e) => {
    e.preventDefault();
    run(() => (isEdit ? api.planning.update(task.id, payload()) : api.planning.create(payload())),
        isEdit ? 'Tâche modifiée' : 'Tâche planifiée');
  };

  const remove = () => {
    if (window.confirm('Supprimer cette tâche ?')) run(() => api.planning.remove(task.id), 'Tâche supprimée');
  };

  // Enregistre d'abord les modifications, puis crée l'intervention liée
  const toIntervention = () => run(async () => {
    await api.planning.update(task.id, payload());
    await api.planning.toIntervention(task.id);
  }, 'Intervention créée dans Interventions');

  const canConvert = isEdit && !task.interventionId && TYPES.some((t) => t.value === f.categorie);

  return (
    <Modal title={isEdit ? 'Modifier la tâche' : 'Planifier une tâche'} onClose={onClose} width={620}>
      <form className="form" onSubmit={submit}>
        <label>Titre *<input autoFocus required value={f.titre} onChange={set('titre')} placeholder="Ex : Installation Sage BI chez LMPS" /></label>

        <div className="row">
          <label>Catégorie
            <select value={f.categorie} onChange={set('categorie')}>
              {CATEGORIES_PLANNING.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </label>
          <label>Client
            <input list="planning-clients" value={f.client} onChange={set('client')} />
            <datalist id="planning-clients">{clients.map((c) => <option key={c.id} value={c.nom} />)}</datalist>
          </label>
        </div>

        <label className="check">
          <input type="checkbox" checked={f.journeeEntiere} onChange={set('journeeEntiere')} /> Journée entière
        </label>

        <div className="row">
          <label>Début *<input type="date" required value={f.dateDebut}
                 onChange={(e) => setF({ ...f, dateDebut: e.target.value, dateFin: f.dateFin < e.target.value ? e.target.value : f.dateFin })} /></label>
          {!f.journeeEntiere && <label>Heure<input type="time" required value={f.heureDebut} onChange={set('heureDebut')} /></label>}
          <label>Fin *<input type="date" required min={f.dateDebut} value={f.dateFin} onChange={set('dateFin')} /></label>
          {!f.journeeEntiere && <label>Heure<input type="time" required value={f.heureFin} onChange={set('heureFin')} /></label>}
        </div>

        <label>Statut
          <select value={f.statut} onChange={set('statut')}>
            {STATUTS_PLANNING.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>Notes<textarea rows={3} value={f.notes} onChange={set('notes')} /></label>

        {isEdit && (
          <div className="time-spent">
            <span>Temps passé : <b>{task.tempsPasseMin ? `${Math.floor(task.tempsPasseMin / 60)} h ${String(task.tempsPasseMin % 60).padStart(2, '0')}` : '—'}</b></span>
            <TimerButton planningId={task.id} label />
          </div>
        )}

        {task.interventionId && (
          <p className="linked"><CheckCircle2 size={16} /> Liée à l'intervention n° {task.interventionId}</p>
        )}

        <footer className="form-actions split">
          <div>
            {isEdit && <button type="button" className="btn btn-light danger-text" disabled={saving} onClick={remove}><Trash2 size={15} /> Supprimer</button>}
            {canConvert && (
              <button type="button" className="btn btn-light" disabled={saving} onClick={toIntervention}
                      title="Crée la ligne correspondante dans Interventions (client obligatoire)">
                <ArrowRightCircle size={15} /> Créer l'intervention
              </button>
            )}
          </div>
          <div>
            <button type="button" className="btn btn-light" onClick={onClose}>Annuler</button>
            <button className="btn btn-primary" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
          </div>
        </footer>
      </form>
    </Modal>
  );
}
