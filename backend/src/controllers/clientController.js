const Client = require('../models/clientModel');
const ClientFiche = require('../models/clientFicheModel');
const { parseId, orNotFound } = require('../utils/AppError');

exports.list = async (req, res) => {
  res.json(await Client.findAll());
};

exports.get = async (req, res) => {
  res.json(orNotFound(await Client.findById(parseId(req.params.id)), 'Client'));
};

exports.create = async (req, res) => {
  const id = await Client.create(req.body);
  res.status(201).json(await Client.findById(id));
};

exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  orNotFound(await Client.update(id, req.body), 'Client');
  res.json(await Client.findById(id));
};

// Suppression : admin uniquement (voir clientRoutes)
exports.remove = async (req, res) => {
  orNotFound(await Client.remove(parseId(req.params.id)), 'Client');
  res.status(204).end();
};

// ----- Fiche technique (partagée par l'équipe) -----
// GET /api/clients/:id/fiche → { client, fiche, contacts, interventions }
exports.getFiche = async (req, res) => {
  const id = parseId(req.params.id);
  const client = orNotFound(await Client.findById(id), 'Client');
  res.json({ client, ...(await ClientFiche.get(id)) });
};

exports.saveFiche = async (req, res) => {
  const id = parseId(req.params.id);
  orNotFound(await Client.findById(id), 'Client');
  res.json(await ClientFiche.upsert(id, req.body, req.user.id));
};

exports.addContact = async (req, res) => {
  const id = parseId(req.params.id);
  orNotFound(await Client.findById(id), 'Client');
  res.status(201).json(await ClientFiche.addContact(id, req.body));
};

exports.updateContact = async (req, res) => {
  res.json(orNotFound(
    await ClientFiche.updateContact(parseId(req.params.id), parseId(req.params.contactId), req.body), 'Contact'));
};

exports.removeContact = async (req, res) => {
  orNotFound(await ClientFiche.removeContact(parseId(req.params.id), parseId(req.params.contactId)), 'Contact');
  res.status(204).end();
};
