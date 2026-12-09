const User = require('../models/userModel');
const { AppError, parseId, orNotFound } = require('../utils/AppError');

exports.list = async (req, res) => {
  res.json(await User.findAll());
};

exports.create = async (req, res) => {
  res.status(201).json(await User.create(req.body));
};

exports.update = async (req, res) => {
  const id = parseId(req.params.id);
  orNotFound(await User.findById(id), 'Utilisateur');

  // Empêche de se bloquer soi-même ou de supprimer le dernier admin
  const losesAdmin = req.body.role !== 'admin' || !req.body.actif;
  if (losesAdmin && id === req.user.id) {
    throw new AppError(400, 'Vous ne pouvez pas retirer vos propres droits admin ni désactiver votre compte');
  }
  if (losesAdmin && (await User.countActiveAdmins(id)) === 0) {
    throw new AppError(400, 'Il doit rester au moins un administrateur actif');
  }
  res.json(await User.update(id, req.body));
};

// PUT /api/users/:id/password  { password } → réinitialisation par l'admin
exports.resetPassword = async (req, res) => {
  orNotFound(await User.setPassword(parseId(req.params.id), req.body.password), 'Utilisateur');
  res.json({ ok: true });
};
