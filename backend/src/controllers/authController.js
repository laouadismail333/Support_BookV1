const User = require('../models/userModel');
const { signToken } = require('../middlewares/auth');
const { AppError } = require('../utils/AppError');

// POST /api/auth/login  { login, password }
exports.login = async (req, res) => {
  const user = await User.authenticate(req.body.login, req.body.password);
  if (!user) throw new AppError(401, 'Identifiant ou mot de passe incorrect');
  res.json({ token: signToken(user), user });
};

// GET /api/auth/me
exports.me = async (req, res) => {
  res.json(req.user);
};

// PUT /api/auth/password  { ancien, nouveau }
exports.changePassword = async (req, res) => {
  if (!(await User.checkPassword(req.user.id, req.body.ancien))) {
    throw new AppError(400, 'Mot de passe actuel incorrect');
  }
  await User.setPassword(req.user.id, req.body.nouveau);
  res.json({ ok: true });
};
