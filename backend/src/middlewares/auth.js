const jwt = require('jsonwebtoken');
const { sql, query } = require('../config/db');
const { AppError } = require('../utils/AppError');

const secret = () => {
  if (!process.env.JWT_SECRET) throw new AppError(500, 'JWT_SECRET manquant dans .env');
  return process.env.JWT_SECRET;
};

const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, secret(), { expiresIn: process.env.JWT_EXPIRES || '12h' });

/** Vérifie le jeton et recharge l'utilisateur (un compte désactivé est refusé immédiatement). */
async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new AppError(401, 'Connexion requise');

    let payload;
    try { payload = jwt.verify(token, secret()); }
    catch { throw new AppError(401, 'Session expirée, reconnectez-vous'); }

    const r = await query('SELECT Id AS id, Nom AS nom, Login AS login, Role AS role, Actif AS actif FROM dbo.Users WHERE Id = @id',
      { id: [sql.Int, payload.id] });
    const user = r.recordset[0];
    if (!user || !user.actif) throw new AppError(401, 'Compte désactivé ou supprimé');

    req.user = user;
    next();
  } catch (e) { next(e); }
}

function requireAdmin(req, res, next) {
  if (req.user?.role !== 'admin') return next(new AppError(403, 'Réservé à l\'administrateur'));
  next();
}

/** Limite les tentatives de connexion : 8 essais / 5 min par IP + login. */
const attempts = new Map();
function loginLimiter(req, res, next) {
  const key = `${req.ip}|${String(req.body?.login || '').toLowerCase()}`;
  const now = Date.now();
  const list = (attempts.get(key) || []).filter((t) => now - t < 5 * 60 * 1000);
  if (list.length >= 8) return next(new AppError(429, 'Trop de tentatives. Réessayez dans quelques minutes.'));
  list.push(now);
  attempts.set(key, list);
  res.on('finish', () => { if (res.statusCode === 200) attempts.delete(key); });
  next();
}

/** Propriétaire de la ligne ou admin, sinon 403. */
function assertOwnerOrAdmin(req, ownerId, label = 'cet élément') {
  if (req.user.role !== 'admin' && ownerId !== req.user.id) {
    throw new AppError(403, `Vous ne pouvez modifier que vos propres données (${label})`);
  }
}

module.exports = { signToken, requireAuth, requireAdmin, loginLimiter, assertOwnerOrAdmin };
