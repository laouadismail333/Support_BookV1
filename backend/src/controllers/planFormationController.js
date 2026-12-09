const PlanFormation = require('../models/planFormationModel');

exports.get = async (req, res) => {
  res.json(await PlanFormation.get(req.user.id));
};

exports.upsert = async (req, res) => {
  res.json(await PlanFormation.upsert(req.user.id, req.body));
};
