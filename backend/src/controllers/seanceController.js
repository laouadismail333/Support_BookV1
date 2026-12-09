const Seance = require('../models/seanceModel');
const { parseId, orNotFound } = require('../utils/AppError');

// GET /api/seances?formateur=&categorie=&from=&to=  (séances de l'utilisateur connecté)
exports.list = async (req, res) => {
  const rows = await Seance.findAll(req.user.id, req.query);
  const totalHeures = rows.reduce((a, s) => a + Number(s.dureeHeures || 0), 0);
  res.json({ total: rows.length, totalHeures, data: rows });
};

exports.get = async (req, res) => {
  res.json(orNotFound(await Seance.findById(req.user.id, parseId(req.params.id)), 'Séance'));
};

exports.create = async (req, res) => {
  res.status(201).json(await Seance.create(req.user.id, req.body));
};

exports.update = async (req, res) => {
  res.json(orNotFound(await Seance.update(req.user.id, parseId(req.params.id), req.body), 'Séance'));
};

exports.remove = async (req, res) => {
  orNotFound(await Seance.remove(req.user.id, parseId(req.params.id)), 'Séance');
  res.status(204).end();
};
