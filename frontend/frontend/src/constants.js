export const TYPES = [
  { value: 'Intervention', label: 'Intervention' },
  { value: 'Support', label: 'Support' },
  { value: 'Developpement', label: 'Développement' },
];
export const typeLabel = (t) => TYPES.find((x) => x.value === t)?.label ?? t;

export const STATUTS = ['En attente', 'En cours', 'Traité'];
export const ETATS = ['À voir', 'En cours', 'Vu', 'Maîtrisé'];

export const STATUT_COLORS = { 'Traité': '#12998e', 'En cours': '#1e63d6', 'En attente': '#d9820b' };
export const ETAT_COLORS = { 'Vu': '#12998e', 'Maîtrisé': '#164fb0', 'En cours': '#2f80ed', 'À voir': '#d9820b' };

/** '2026-12-02' → '02/12/2026' (sans décalage de fuseau) */
export const fmtDate = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '');
export const today = () => new Date().toISOString().slice(0, 10);
export const fmtH = (h) => (h === null || h === undefined || h === '' ? '—' : `${Number(h)} h`);

/* ---------- Planning ---------- */
export const CATEGORIES_PLANNING = [
  { value: 'Intervention', label: 'Intervention', color: '#2d4a8f' },
  { value: 'Support', label: 'Support', color: '#2f80ed' },
  { value: 'Developpement', label: 'Développement', color: '#12998e' },
  { value: 'Formation', label: 'Formation', color: '#0ea5c6' },
  { value: 'Reunion', label: 'Réunion', color: '#e08a0b' },
  { value: 'Personnel', label: 'Personnel', color: '#64748b' },
];
export const categorie = (v) => CATEGORIES_PLANNING.find((c) => c.value === v) ?? CATEGORIES_PLANNING[0];
export const STATUTS_PLANNING = ['Planifié', 'Fait', 'Annulé'];

const pad = (n) => String(n).padStart(2, '0');
/** Date JS → 'AAAA-MM-JJTHH:mm' en heure locale */
export const toLocal = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
/** 'AAAA-MM-JJ' + n jours */
export const addDays = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
/** Durée en heures entre deux 'AAAA-MM-JJTHH:mm' */
export const dureeH = (debut, fin) => Math.round(((Date.parse(fin) - Date.parse(debut)) / 3600000) * 4) / 4;
