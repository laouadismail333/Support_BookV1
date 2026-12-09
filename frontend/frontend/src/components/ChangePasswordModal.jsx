import { useState } from 'react';
import toast from 'react-hot-toast';
import Modal from './Modal';
import { api } from '../api/client';

export default function ChangePasswordModal({ onClose }) {
  const [f, setF] = useState({ ancien: '', nouveau: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (f.nouveau !== f.confirm) return toast.error('Les deux mots de passe ne correspondent pas');
    setBusy(true);
    try {
      await api.auth.changePassword(f.ancien, f.nouveau);
      toast.success('Mot de passe modifié');
      onClose();
    } catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  };

  return (
    <Modal title="Changer mon mot de passe" onClose={onClose} width={420}>
      <form className="form" onSubmit={submit}>
        <label>Mot de passe actuel<input type="password" required autoFocus autoComplete="current-password" value={f.ancien} onChange={set('ancien')} /></label>
        <label>Nouveau mot de passe (6 caractères min.)<input type="password" required minLength={6} autoComplete="new-password" value={f.nouveau} onChange={set('nouveau')} /></label>
        <label>Confirmer<input type="password" required minLength={6} autoComplete="new-password" value={f.confirm} onChange={set('confirm')} /></label>
        <footer className="form-actions">
          <button type="button" className="btn btn-light" onClick={onClose}>Annuler</button>
          <button className="btn btn-primary" disabled={busy}>Enregistrer</button>
        </footer>
      </form>
    </Modal>
  );
}
