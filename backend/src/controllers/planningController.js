const Planning = require('../models/planningModel');
const Intervention = require('../models/interventionModel');
const { AppError, parseId, orNotFound } = require('../utils/AppError');
const { TYPES } = require('../utils/constants');

const checkDates = ({ debut, fin }) => {
  if (Date.parse(fin) <= Date.parse(debut)) throw new AppError(400, 'La fin doit être après le début');
};

// 'AAAA-MM-JJ' moins un jour (fin exclusive des journées entières)
const veille = (d) => new Date(Date.parse(`${d}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);

// GET /api/planning?from=&to=&categorie=&statut=
exports.list = async (req, res) => {
  res.json(await Planning.findAll(req.user.id, req.query));
};

exports.get = async (req, res) => {
  res.json(orNotFound(await Planning.findById(req.user.id, parseId(req.params.id)), 'Tâche'));
};

exports.create = async (req, res) => {
  checkDates(req.body);
  res.status(201).json(await Planning.create(req.user.id, req.body));
};

exports.update = async (req, res) => {
  checkDates(req.body);
  res.json(orNotFound(await Planning.update(req.user.id, parseId(req.params.id), req.body), 'Tâche'));
};

exports.move = async (req, res) => {
  checkDates(req.body);
  res.json(orNotFound(await Planning.move(req.user.id, parseId(req.params.id), req.body), 'Tâche'));
};

exports.updateStatut = async (req, res) => {
  res.json(orNotFound(await Planning.updateStatut(req.user.id, parseId(req.params.id), req.body.statut), 'Tâche'));
};

exports.remove = async (req, res) => {
  orNotFound(await Planning.remove(req.user.id, parseId(req.params.id)), 'Tâche');
  res.status(204).end();
};

/** POST /api/planning/:id/intervention → crée l'intervention correspondante et la lie à la tâche */
exports.toIntervention = async (req, res) => {
  const id = parseId(req.params.id);
  const t = orNotFound(await Planning.findById(req.user.id, id), 'Tâche');

  if (t.interventionId) throw new AppError(409, 'Cette tâche est déjà liée à une intervention');
  if (!TYPES.includes(t.categorie)) {
    throw new AppError(400, 'Seules les tâches Intervention, Support ou Développement deviennent des interventions');
  }
  if (!t.client) throw new AppError(400, 'Renseignez le client de la tâche avant de créer l\'intervention');

  const dateDebut = t.debut.slice(0, 10);
  let dateFin = t.journeeEntiere ? veille(t.fin.slice(0, 10)) : t.fin.slice(0, 10);
  if (dateFin <= dateDebut) dateFin = null;

  const jours = dateFin ? Math.round((Date.parse(dateFin) - Date.parse(dateDebut)) / 86400000) + 1 : 1;
  // Temps chronométré s'il existe, sinon durée planifiée (arrondi au quart d'heure)
  const heures = t.tempsPasseMin > 0 ? Math.max(0.25, Math.round(t.tempsPasseMin / 15) / 4)
    : t.journeeEntiere ? null
    : Math.round(((Date.parse(t.fin) - Date.parse(t.debut)) / 3600000) * 4) / 4;

  const intervention = await Intervention.create({
    type: t.categorie,
    dateDebut,
    dateFin,
    client: t.client,
    objet: t.titre,
    contact: null,
    statut: t.statut === 'Fait' ? 'Traité' : 'En cours',
    jours,
    heures,
  }, req.user.id);
  const planning = await Planning.linkIntervention(req.user.id, id, intervention.id);
  res.status(201).json({ planning, intervention });
};
