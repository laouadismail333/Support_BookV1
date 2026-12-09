import { useState } from 'react';
import toast from 'react-hot-toast';
import { Users as UsersIcon, Plus, Pencil, KeyRound } from 'lucide-react';
import useAsync from '../hooks/useAsync';
import { api } from '../api/client';
import { useAuth } from '../auth';
import PageHeader from '../components/PageHeader';
import StateView from '../components/StateView';
import Modal from '../components/Modal';
import Badge from '../components/Badge';

const fmtDT = (v) => (v ? new Date(v).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : 'Jamais');

export default function Users() {
  const { user: me } = useAuth();
  const { data, loading, error, reload } = useAsync(() => api.users.list(), []);
  const [editing, setEditing] = useState(null);   // { id?, nom, login, role, actif, password? }
  const [resetFor, setResetFor] = useState(null);
  const [pwd, setPwd] = useState('');
  const set = (k) => (e) => setEditing({ ...editing, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    try {
      const { id, nom, login, role, actif, password } = editing;
      id ? await api.users.update(id, { nom, login, role, actif })
         : await api.users.create({ nom, login, role, password });
      toast.success(id ? 'Utilisateur modifié' : `Compte créé — communiquez l'identifiant « ${login} » et le mot de passe`);
      setEditing(null); reload();
    } catch (err) { toast.error(err.message); }
  };

  const reset = async (e) => {
    e.preventDefault();
    try {
      await api.users.resetPassword(resetFor.id, pwd);
      toast.success(`Mot de passe de ${resetFor.nom} réinitialisé`);
      setResetFor(null); setPwd('');
    } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="page">
      <PageHeader title="Utilisateurs" subtitle="Comptes de l'équipe (réservé à l'administrateur)" icon={UsersIcon}>
        <button className="btn btn-primary" onClick={() => setEditing({ nom: '', login: '', role: 'consultant', actif: true, password: '' })}>
          <Plus size={16} /> Utilisateur
        </button>
      </PageHeader>

      <div className="card no-pad">
        <StateView loading={loading} error={error} onRetry={reload} empty={data?.length === 0}>
          <table className="table">
            <thead><tr><th>Nom</th><th>Identifiant</th><th>Rôle</th><th>Statut</th><th>Dernière connexion</th><th /></tr></thead>
            <tbody>
              {data?.map((u) => (
                <tr key={u.id} className={u.actif ? '' : 'inactive'}>
                  <td><b>{u.nom}</b>{u.id === me.id && <span className="muted small"> (vous)</span>}</td>
                  <td>{u.login}</td>
                  <td><Badge label={u.role === 'admin' ? 'Admin' : 'Consultant'} color={u.role === 'admin' ? '#1e63d6' : '#12998e'} /></td>
                  <td><Badge label={u.actif ? 'Actif' : 'Désactivé'} color={u.actif ? '#12998e' : '#8a94a6'} /></td>
                  <td className="muted">{fmtDT(u.lastLoginAt)}</td>
                  <td className="actions">
                    <button className="icon-btn" title="Réinitialiser le mot de passe" onClick={() => { setResetFor(u); setPwd(''); }}><KeyRound size={15} /></button>
                    <button className="icon-btn" title="Modifier" onClick={() => setEditing({ ...u })}><Pencil size={15} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </StateView>
      </div>
      <p className="muted small">Un compte n'est jamais supprimé (ses interventions restent dans l'historique) : désactivez-le pour bloquer l'accès.</p>

      {editing && (
        <Modal title={editing.id ? 'Modifier l\'utilisateur' : 'Nouvel utilisateur'} onClose={() => setEditing(null)} width={480}>
          <form className="form" onSubmit={save}>
            <label>Nom complet *<input autoFocus required value={editing.nom} onChange={set('nom')} placeholder="Ex : Said Alayoua" /></label>
            <div className="row">
              <label>Identifiant *<input required value={editing.login} onChange={set('login')} placeholder="Ex : said" autoComplete="off" /></label>
              <label>Rôle
                <select value={editing.role} onChange={set('role')}>
                  <option value="consultant">Consultant</option>
                  <option value="admin">Administrateur</option>
                </select>
              </label>
            </div>
            {!editing.id && (
              <label>Mot de passe initial * (6 caractères min.)
                <input required minLength={6} value={editing.password} onChange={set('password')} autoComplete="new-password" />
              </label>
            )}
            {editing.id && (
              <label className="check"><input type="checkbox" checked={editing.actif} onChange={set('actif')} /> Compte actif</label>
            )}
            <footer className="form-actions">
              <button type="button" className="btn btn-light" onClick={() => setEditing(null)}>Annuler</button>
              <button className="btn btn-primary">Enregistrer</button>
            </footer>
          </form>
        </Modal>
      )}

      {resetFor && (
        <Modal title={`Nouveau mot de passe — ${resetFor.nom}`} onClose={() => setResetFor(null)} width={420}>
          <form className="form" onSubmit={reset}>
            <label>Nouveau mot de passe (6 caractères min.)
              <input autoFocus required minLength={6} value={pwd} onChange={(e) => setPwd(e.target.value)} autoComplete="new-password" />
            </label>
            <footer className="form-actions">
              <button type="button" className="btn btn-light" onClick={() => setResetFor(null)}>Annuler</button>
              <button className="btn btn-primary">Réinitialiser</button>
            </footer>
          </form>
        </Modal>
      )}
    </div>
  );
}
