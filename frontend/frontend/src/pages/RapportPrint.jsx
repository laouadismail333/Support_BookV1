import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Layers, Printer } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../auth';
import { fmtDate, typeLabel } from '../constants';
import './RapportPrint.css';

/** Version imprimable du rapport (Ctrl+P → « Enregistrer au format PDF »). */
export default function RapportPrint() {
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    api.reports.activite(Object.fromEntries(params)).then(setData).catch((e) => setErr(e.message));
  }, [params]);

  // Ouvre la boîte d'impression une fois le rapport affiché
  useEffect(() => {
    if (!data) return undefined;
    document.title = `Rapport d'activité ${data.periode.from} → ${data.periode.to}`;
    const t = setTimeout(() => window.print(), 400);
    return () => clearTimeout(t);
  }, [data]);

  if (err) return <div className="print-page"><p>Erreur : {err}</p></div>;
  if (!data) return <div className="print-page"><p>Préparation du rapport…</p></div>;

  const filtres = [
    data.lignes[0] && params.get('clientId') && `Client : ${data.lignes[0].client}`,
    params.get('userId') && data.lignes[0] && `Consultant : ${data.lignes[0].consultant}`,
    params.get('type') && `Type : ${typeLabel(params.get('type'))}`,
  ].filter(Boolean).join(' · ');

  return (
    <div className="print-page">
      <button className="no-print btn btn-primary print-btn" onClick={() => window.print()}><Printer size={16} /> Imprimer / PDF</button>

      <header className="print-head">
        <div className="print-brand"><Layers size={22} /> SupportBook</div>
        <div className="print-meta">Édité le {new Date().toLocaleDateString('fr-FR')} par {user.nom}</div>
      </header>

      <h1>Rapport d'activité</h1>
      <p className="print-sub">Du {fmtDate(data.periode.from)} au {fmtDate(data.periode.to)}{filtres && ` — ${filtres}`}</p>

      <div className="print-kpis">
        <div><strong>{data.totaux.lignes}</strong><span>dossiers</span></div>
        <div><strong>{data.totaux.jours}</strong><span>jours</span></div>
        <div><strong>{data.totaux.heures} h</strong><span>heures saisies</span></div>
        <div><strong>{data.parClient.length}</strong><span>clients</span></div>
      </div>

      <div className="print-split">
        <table>
          <thead><tr><th>Client</th><th>Dossiers</th><th>Jours</th><th>Heures</th></tr></thead>
          <tbody>{data.parClient.map((r) => <tr key={r.client}><td>{r.client}</td><td>{r.nb}</td><td>{Number(r.jours)}</td><td>{Number(r.heures)}</td></tr>)}</tbody>
        </table>
        <table>
          <thead><tr><th>Type</th><th>Dossiers</th><th>Jours</th><th>Heures</th></tr></thead>
          <tbody>{data.parType.map((r) => <tr key={r.type}><td>{typeLabel(r.type)}</td><td>{r.nb}</td><td>{Number(r.jours)}</td><td>{Number(r.heures)}</td></tr>)}</tbody>
        </table>
      </div>

      <h2>Détail des interventions</h2>
      <table className="print-detail">
        <thead><tr><th>Date</th><th>Type</th><th>Client</th><th>Consultant</th><th>Objet</th><th>Statut</th><th>J</th><th>H</th></tr></thead>
        <tbody>
          {data.lignes.map((l, i) => (
            <tr key={i}>
              <td>{fmtDate(l.dateDebut)}{l.dateFin && <><br />→ {fmtDate(l.dateFin)}</>}</td>
              <td>{typeLabel(l.type)}</td><td>{l.client}</td><td>{l.consultant}</td><td>{l.objet}</td>
              <td>{l.statut}</td><td>{Number(l.jours)}</td><td>{l.heures === null ? '' : Number(l.heures)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><td colSpan={6}>Total</td><td>{data.totaux.jours}</td><td>{data.totaux.heures}</td></tr></tfoot>
      </table>
    </div>
  );
}
