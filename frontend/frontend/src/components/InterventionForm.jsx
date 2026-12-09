import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal';
import { api } from '../api/client';
import { TYPES, STATUTS, today } from '../constants';

const EMPTY = { type: 'Intervention', dateDebut: today(), dateFin: '', client: '', objet: '', contact: '', statut: 'En attente', jours: 1, heures: '' };

export default function InterventionForm({ initial, defaultType, clients = [], onClose, onSaved }) {
  const [f, setF] = useState(() => ({
    ...EMPTY,
    ...(defaultType && { type: defaultType }),
    ...(initial && { ...initial, dateFin: initial.dateFin || '', contact: initial.contact || '', heures: initial.heures ?? '' }),
  }));
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { type: f.type, dateDebut: f.dateDebut, dateFin: f.dateFin, client: f.client, objet: f.objet,
                        contact: f.contact, statut: f.statut, jours: f.jours, heures: f.heures };
      initial ? await api.interventions.update(initial.id, payload) : await api.interventions.create(payload);
      toast.success(initial ? 'Modifié' : 'Ajouté');
      onSaved();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={initial ? 'Modifier' : 'Nouvelle entrée'} onClose={onClose} width={640}>
      <form className="form" onSubmit={submit}>
        <div className="row">
          <label>Type
            <select value={f.type} onChange={set('type')}>
              {TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          <label>Statut
            <select value={f.statut} onChange={set('statut')}>
              {STATUTS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>
        <div className="row">
          <label>Date début *<input type="date" required value={f.dateDebut} onChange={set('dateDebut')} /></label>
          <label>Date fin<input type="date" min={f.dateDebut} value={f.dateFin} onChange={set('dateFin')} /></label>
        </div>
        <div className="row">
          <label>Client *
            <input list="clients-list" required value={f.client} onChange={set('client')} placeholder="Choisir ou saisir un nouveau" />
            <datalist id="clients-list">{clients.map((c) => <option key={c.id} value={c.nom} />)}</datalist>
          </label>
          <label>Contact<input value={f.contact} onChange={set('contact')} /></label>
        </div>
        <label>Objet *<textarea required rows={3} value={f.objet} onChange={set('objet')} /></label>
        <div className="row">
          <label>Jours<input type="number" min="0" step="0.5" value={f.jours} onChange={set('jours')} /></label>
          <label>Heures<input type="number" min="0" step="0.25" value={f.heures} onChange={set('heures')} /></label>
        </div>
        <footer className="form-actions">
          <button type="button" className="btn btn-light" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Enregistrement…' : 'Enregistrer'}</button>
        </footer>
      </form>
    </Modal>
  );
}
