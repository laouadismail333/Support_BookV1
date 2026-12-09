import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Building2, ArrowLeft, Pencil, Plus, Trash2, Phone, Mail, Server, Database, KeyRound, MonitorSmartphone, Package, Copy } from 'lucide-react';
import useAsync from '../hooks/useAsync';
import { api } from '../api/client';
import { STATUT_COLORS, fmtDate, fmtH, typeLabel } from '../constants';
import PageHeader from '../components/PageHeader';
import StateView from '../components/StateView';
import Modal from '../components/Modal';
import Badge from '../components/Badge';

const ACCES = ['RDP', 'AnyDesk', 'TeamViewer', 'VPN', 'Sur site', 'Autre'];
const EMPTY_FICHE = { versionSage: '', modules: '', serveur: '', instanceSQL: '', basesDonnees: '', licence: '', accesType: '', accesDetails: '', notes: '' };
const EMPTY_CONTACT = { nom: '', fonction: '', telephone: '', email: '', notes: '' };

const copy = (v) => navigator.clipboard?.writeText(v).then(() => toast.success('Copié'), () => {});

function Field({ icon: Icon, label, value, copyable }) {
  return (
    <div className="fiche-field">
      <span className="fiche-label"><Icon size={15} /> {label}</span>
      <span className="fiche-value">
        {value || <span className="muted">—</span>}
        {copyable && value && <button className="icon-btn" title="Copier" onClick={() => copy(value)}><Copy size={13} /></button>}
      </span>
    </div>
  );
}

export default function ClientFiche() {
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(() => api.clients.fiche(id), [id]);
  const [editFiche, setEditFiche] = useState(null);
  const [editContact, setEditContact] = useState(null);

  const saveFiche = async (e) => {
    e.preventDefault();
    try { await api.clients.saveFiche(id, editFiche); toast.success('Fiche enregistrée'); setEditFiche(null); reload(); }
    catch (err) { toast.error(err.message); }
  };
  const saveContact = async (e) => {
    e.preventDefault();
    try {
      const { id: cid, nom, fonction, telephone, email, notes } = editContact;
      const body = { nom, fonction, telephone, email, notes };
      cid ? await api.clients.updateContact(id, cid, body) : await api.clients.addContact(id, body);
      toast.success('Contact enregistré'); setEditContact(null); reload();
    } catch (err) { toast.error(err.message); }
  };
  const removeContact = async (c) => {
    if (!window.confirm(`Supprimer le contact ${c.nom} ?`)) return;
    try { await api.clients.removeContact(id, c.id); reload(); } catch (err) { toast.error(err.message); }
  };

  const f = data?.fiche;
  const c = data?.client;
  const setF = (k) => (e) => setEditFiche({ ...editFiche, [k]: e.target.value });
  const setC = (k) => (e) => setEditContact({ ...editContact, [k]: e.target.value });

  return (
    <div className="page">
      <StateView loading={loading} error={error} onRetry={reload}>
        {c && (
          <>
            <PageHeader title={c.nom} icon={Building2}
                        subtitle={`${c.nbInterventions} dossiers · ${Number(c.totalJours)} jours · ${Number(c.totalHeures)} h`}>
              <Link to="/clients" className="btn btn-light"><ArrowLeft size={16} /> Clients</Link>
              <button className="btn btn-primary" onClick={() => setEditFiche({ ...EMPTY_FICHE, ...Object.fromEntries(Object.entries(f || {}).map(([k, v]) => [k, v ?? ''])) })}>
                <Pencil size={16} /> Modifier la fiche
              </button>
            </PageHeader>

            <div className="fiche-grid">
              <section className="card">
                <h3>Fiche technique</h3>
                {!f && <p className="muted">Aucune information pour ce client. Cliquez sur « Modifier la fiche » pour la remplir.</p>}
                <Field icon={Package} label="Version Sage" value={f?.versionSage} />
                <Field icon={Package} label="Modules" value={f?.modules} />
                <Field icon={Server} label="Serveur" value={f?.serveur} copyable />
                <Field icon={Database} label="Instance SQL" value={f?.instanceSQL} copyable />
                <Field icon={Database} label="Bases de données" value={f?.basesDonnees} copyable />
                <Field icon={KeyRound} label="Licence" value={f?.licence} />
                <Field icon={MonitorSmartphone} label="Accès distant" value={[f?.accesType, f?.accesDetails].filter(Boolean).join(' — ')} copyable />
                {f?.notes && <div className="fiche-notes"><b>Notes</b><p className="pre">{f.notes}</p></div>}
                {f?.updatedAt && <p className="muted small">Mis à jour le {new Date(f.updatedAt).toLocaleDateString('fr-FR')}{f.updatedBy && ` par ${f.updatedBy}`}</p>}
              </section>

              <section className="card">
                <div className="card-title-row">
                  <h3>Contacts</h3>
                  <button className="btn btn-light btn-sm" onClick={() => setEditContact({ ...EMPTY_CONTACT })}><Plus size={14} /> Contact</button>
                </div>
                {data.contacts.length === 0 ? <p className="muted">Aucun contact.</p> : (
                  <ul className="contact-list">
                    {data.contacts.map((ct) => (
                      <li key={ct.id}>
                        <div>
                          <b>{ct.nom}</b>{ct.fonction && <span className="muted"> · {ct.fonction}</span>}
                          <div className="contact-links">
                            {ct.telephone && <a href={`tel:${ct.telephone.replace(/\s/g, '')}`}><Phone size={13} /> {ct.telephone}</a>}
                            {ct.email && <a href={`mailto:${ct.email}`}><Mail size={13} /> {ct.email}</a>}
                          </div>
                          {ct.notes && <small className="muted">{ct.notes}</small>}
                        </div>
                        <span className="actions">
                          <button className="icon-btn" onClick={() => setEditContact({ ...EMPTY_CONTACT, ...Object.fromEntries(Object.entries(ct).map(([k, v]) => [k, v ?? ''])) })}><Pencil size={15} /></button>
                          <button className="icon-btn danger" onClick={() => removeContact(ct)}><Trash2 size={15} /></button>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <section className="card no-pad">
              <h3 className="pad-title">Dernières interventions</h3>
              {data.interventions.length === 0 ? <p className="state">Aucune intervention.</p> : (
                <table className="table">
                  <thead><tr><th>Date</th><th>Type</th><th>Objet</th><th>Consultant</th><th>Statut</th><th className="num">Heures</th></tr></thead>
                  <tbody>
                    {data.interventions.map((i) => (
                      <tr key={i.id}>
                        <td className="nowrap">{fmtDate(i.dateDebut)}</td>
                        <td>{typeLabel(i.type)}</td>
                        <td className="objet">{i.objet}{i.nbSolutions > 0 && <span className="count">{i.nbSolutions} sol.</span>}</td>
                        <td className="muted">{i.consultant}</td>
                        <td><Badge label={i.statut} color={STATUT_COLORS[i.statut]} /></td>
                        <td className="num">{fmtH(i.heures)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </>
        )}
      </StateView>

      {editFiche && (
        <Modal title={`Fiche technique — ${c.nom}`} onClose={() => setEditFiche(null)} width={680}>
          <form className="form" onSubmit={saveFiche}>
            <div className="row">
              <label>Version Sage<input value={editFiche.versionSage} onChange={setF('versionSage')} placeholder="Sage 100 i7 V12" /></label>
              <label>Modules<input value={editFiche.modules} onChange={setF('modules')} placeholder="Comptabilité, Gestion commerciale, Paie" /></label>
            </div>
            <div className="row">
              <label>Serveur<input value={editFiche.serveur} onChange={setF('serveur')} placeholder="SRV-SAGE / 192.168.1.10" /></label>
              <label>Instance SQL<input value={editFiche.instanceSQL} onChange={setF('instanceSQL')} placeholder="SRV-SAGE\SAGE100" /></label>
            </div>
            <label>Bases de données<input value={editFiche.basesDonnees} onChange={setF('basesDonnees')} placeholder="BIJOU; PAIE_2026" /></label>
            <label>Licence<input value={editFiche.licence} onChange={setF('licence')} placeholder="N° de série, échéance, nombre d'utilisateurs" /></label>
            <div className="row">
              <label>Accès distant
                <select value={editFiche.accesType} onChange={setF('accesType')}>
                  <option value="">—</option>
                  {ACCES.map((a) => <option key={a}>{a}</option>)}
                </select>
              </label>
              <label>Détails d'accès<input value={editFiche.accesDetails} onChange={setF('accesDetails')} placeholder="ID AnyDesk, adresse VPN…" /></label>
            </div>
            <p className="warn small">N'enregistrez pas de mots de passe ici : la fiche est visible par toute l'équipe.</p>
            <label>Notes<textarea rows={4} value={editFiche.notes} onChange={setF('notes')} /></label>
            <footer className="form-actions">
              <button type="button" className="btn btn-light" onClick={() => setEditFiche(null)}>Annuler</button>
              <button className="btn btn-primary">Enregistrer</button>
            </footer>
          </form>
        </Modal>
      )}

      {editContact && (
        <Modal title={editContact.id ? 'Modifier le contact' : 'Nouveau contact'} onClose={() => setEditContact(null)} width={520}>
          <form className="form" onSubmit={saveContact}>
            <div className="row">
              <label>Nom *<input autoFocus required value={editContact.nom} onChange={setC('nom')} /></label>
              <label>Fonction<input value={editContact.fonction} onChange={setC('fonction')} placeholder="Comptable, DSI…" /></label>
            </div>
            <div className="row">
              <label>Téléphone<input value={editContact.telephone} onChange={setC('telephone')} /></label>
              <label>Email<input type="email" value={editContact.email} onChange={setC('email')} /></label>
            </div>
            <label>Notes<input value={editContact.notes} onChange={setC('notes')} /></label>
            <footer className="form-actions">
              <button type="button" className="btn btn-light" onClick={() => setEditContact(null)}>Annuler</button>
              <button className="btn btn-primary">Enregistrer</button>
            </footer>
          </form>
        </Modal>
      )}
    </div>
  );
}
