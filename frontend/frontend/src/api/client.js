import axios from 'axios';

const TOKEN_KEY = 'sb_token';
export const tokenStore = {
  get: () => { try { return localStorage.getItem(TOKEN_KEY); } catch { return null; } },
  set: (t) => { try { localStorage.setItem(TOKEN_KEY, t); } catch { /* navigation privée */ } },
  clear: () => { try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ } },
};

// En production le backend sert le frontend : même adresse → '/api'.
// En développement, vite.config.js redirige '/api' vers http://localhost:3001.
const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

http.interceptors.request.use((cfg) => {
  const t = tokenStore.get();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

// Renvoie directement data ; 401 → retour à la page de connexion
http.interceptors.response.use(
  (res) => res.data,
  async (err) => {
    let d = err.response?.data;
    if (d instanceof Blob) { try { d = JSON.parse(await d.text()); } catch { d = null; } }
    if (err.response?.status === 401 && !err.config.url.includes('/auth/login')) {
      tokenStore.clear();
      window.dispatchEvent(new Event('sb:logout'));
    }
    const msg = d?.details?.join(' • ') || d?.message || (err.response ? err.message : 'API injoignable (backend lancé ?)');
    return Promise.reject(new Error(msg));
  }
);

const crud = (base) => ({
  list:   (params) => http.get(base, { params }),
  get:    (id) => http.get(`${base}/${id}`),
  create: (data) => http.post(base, data),
  update: (id, data) => http.put(`${base}/${id}`, data),
  remove: (id) => http.delete(`${base}/${id}`),
});

/** Télécharge un fichier protégé par le jeton (lien direct impossible). */
async function download(url, params, fallbackName) {
  const res = await http.get(url, { params, responseType: 'blob', transformResponse: (r) => r });
  const blobUrl = URL.createObjectURL(res);
  const a = Object.assign(document.createElement('a'), { href: blobUrl, download: fallbackName });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

export const api = {
  auth: {
    login: (login, password) => http.post('/auth/login', { login, password }),
    me: () => http.get('/auth/me'),
    changePassword: (ancien, nouveau) => http.put('/auth/password', { ancien, nouveau }),
  },

  users: {
    list: () => http.get('/users'),
    create: (data) => http.post('/users', data),
    update: (id, data) => http.put(`/users/${id}`, data),
    resetPassword: (id, password) => http.put(`/users/${id}/password`, { password }),
  },

  stats: (params) => http.get('/stats', { params }),

  clients: {
    ...crud('/clients'),
    fiche: (id) => http.get(`/clients/${id}/fiche`),
    saveFiche: (id, data) => http.put(`/clients/${id}/fiche`, data),
    addContact: (id, data) => http.post(`/clients/${id}/contacts`, data),
    updateContact: (id, cid, data) => http.put(`/clients/${id}/contacts/${cid}`, data),
    removeContact: (id, cid) => http.delete(`/clients/${id}/contacts/${cid}`),
  },

  interventions: {
    ...crud('/interventions'),
    setStatut:   (id, statut) => http.patch(`/interventions/${id}/statut`, { statut }),
    solutions:   (id) => http.get(`/interventions/${id}/solutions`),
    addSolution: (id, data) => http.post(`/interventions/${id}/solutions`, data),
  },

  solutions: crud('/solutions'),

  competences: {
    ...crud('/competences'),
    summary: () => http.get('/competences/summary'),
    setEtat: (id, etat) => http.patch(`/competences/${id}/etat`, { etat }),
  },

  seances: crud('/seances'),

  planning: {
    ...crud('/planning'),
    move:           (id, data) => http.patch(`/planning/${id}/move`, data),
    setStatut:      (id, statut) => http.patch(`/planning/${id}/statut`, { statut }),
    toIntervention: (id) => http.post(`/planning/${id}/intervention`),
  },

  timer: {
    current: () => http.get('/timer'),
    start: (target) => http.post('/timer/start', target),   // { interventionId } ou { planningId }
    stop: () => http.post('/timer/stop'),
    cancel: () => http.post('/timer/cancel'),
  },

  reports: {
    activite: (params) => http.get('/reports/activite', { params }),
    downloadXlsx: (params) => download('/reports/activite.xlsx', params, `rapport-activite_${params.from}_${params.to}.xlsx`),
  },

  plan: {
    get:  () => http.get('/plan-formation'),
    save: (data) => http.put('/plan-formation', data),
  },
};
