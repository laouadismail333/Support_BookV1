const Solution = require('../models/solutionModel');
const { parseId, orNotFound } = require('../utils/AppError');
const { assertOwnerOrAdmin } = require('../middlewares/auth');

// GET /api/solutions?q=  → base de connaissance (partagée)
exports.list = async (req, res) => {
  res.json(await Solution.findAll(req.query));
};

exports.get = async (req, res) => {
  res.json(orNotFound(await Solution.findById(parseId(req.params.id)), 'Solution'));
};

// Modification / suppression : l'auteur ou l'admin
exports.update = async (req, res) => {
  const s = orNotFound(await Solution.findById(parseId(req.params.id)), 'Solution');
  assertOwnerOrAdmin(req, s.userId, 'solution d\'un autre consultant');
  res.json(await Solution.update(s.id, req.body));
};

exports.remove = async (req, res) => {
  const s = orNotFound(await Solution.findById(parseId(req.params.id)), 'Solution');
  assertOwnerOrAdmin(req, s.userId, 'solution d\'un autre consultant');
  await Solution.remove(s.id);
  res.status(204).end();
};
