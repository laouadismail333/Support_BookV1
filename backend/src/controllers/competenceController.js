const Competence = require('../models/competenceModel');
const { parseId, orNotFound } = require('../utils/AppError');

// Chaque consultant ne voit et ne modifie que son propre suivi
// GET /api/competences?etat=&domaine=
exports.list = async (req, res) => {
  res.json(await Competence.findAll(req.user.id, req.query));
};

exports.summary = async (req, res) => {
  res.json(await Competence.summary(req.user.id));
};

exports.get = async (req, res) => {
  res.json(orNotFound(await Competence.findById(req.user.id, parseId(req.params.id)), 'Compétence'));
};

exports.create = async (req, res) => {
  res.status(201).json(await Competence.create(req.user.id, req.body));
};

exports.update = async (req, res) => {
  res.json(orNotFound(await Competence.update(req.user.id, parseId(req.params.id), req.body), 'Compétence'));
};

exports.updateEtat = async (req, res) => {
  res.json(orNotFound(await Competence.updateEtat(req.user.id, parseId(req.params.id), req.body.etat), 'Compétence'));
};

exports.remove = async (req, res) => {
  orNotFound(await Competence.remove(req.user.id, parseId(req.params.id)), 'Compétence');
  res.status(204).end();
};
