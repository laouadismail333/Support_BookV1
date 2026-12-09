const Intervention = require('../models/interventionModel');
const Solution = require('../models/solutionModel');
const { parseId, orNotFound } = require('../utils/AppError');
const { assertOwnerOrAdmin } = require('../middlewares/auth');

/** Charge l'intervention et vérifie que l'utilisateur peut la modifier. */
async function loadOwned(req) {
  const it = orNotFound(await Intervention.findById(parseId(req.params.id)), 'Intervention');
  assertOwnerOrAdmin(req, it.userId, 'intervention d\'un autre consultant');
  return it;
}

// GET /api/interventions?type=&statut=&clientId=&q=&from=&to=&mine=1&userId=
exports.list = async (req, res) => {
  const f = { ...req.query };
  if (f.mine === '1' || f.mine === 'true') f.userId = req.user.id;
  res.json(await Intervention.findAll(f));
};

exports.get = async (req, res) => {
  res.json(orNotFound(await Intervention.findById(parseId(req.params.id)), 'Intervention'));
};

exports.create = async (req, res) => {
  res.status(201).json(await Intervention.create(req.body, req.user.id));
};

exports.update = async (req, res) => {
  const it = await loadOwned(req);
  res.json(await Intervention.update(it.id, req.body));
};

exports.updateStatut = async (req, res) => {
  const it = await loadOwned(req);
  res.json(await Intervention.updateStatut(it.id, req.body.statut));
};

exports.remove = async (req, res) => {
  const it = await loadOwned(req);
  await Intervention.remove(it.id);
  res.status(204).end();
};

// ----- Solutions (base de connaissance partagée : tout le monde peut en ajouter) -----
exports.listSolutions = async (req, res) => {
  const id = parseId(req.params.id);
  orNotFound(await Intervention.findById(id), 'Intervention');
  res.json(await Solution.findByIntervention(id));
};

exports.addSolution = async (req, res) => {
  const id = parseId(req.params.id);
  orNotFound(await Intervention.findById(id), 'Intervention');
  res.status(201).json(await Solution.create(id, req.body, req.user.id));
};
