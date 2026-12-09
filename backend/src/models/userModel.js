const bcrypt = require('bcryptjs');
const { sql, query } = require('../config/db');

const SELECT = `SELECT Id AS id, Nom AS nom, Login AS login, Role AS role, Actif AS actif,
                       CreatedAt AS createdAt, LastLoginAt AS lastLoginAt
                FROM dbo.Users`;

const User = {
  async findAll() {
    return (await query(`${SELECT} ORDER BY Actif DESC, Nom`)).recordset;
  },

  async findById(id) {
    return (await query(`${SELECT} WHERE Id = @id`, { id: [sql.Int, id] })).recordset[0] || null;
  },

  /** Vérifie login + mot de passe. Retourne l'utilisateur (sans hash) ou null. */
  async authenticate(login, password) {
    const r = await query('SELECT Id AS id, Nom AS nom, Login AS login, Role AS role, Actif AS actif, PasswordHash AS hash FROM dbo.Users WHERE Login = @login',
      { login: [sql.NVarChar(50), login] });
    const u = r.recordset[0];
    if (!u || !u.actif || !(await bcrypt.compare(password, u.hash))) return null;
    await query('UPDATE dbo.Users SET LastLoginAt = SYSDATETIME() WHERE Id = @id', { id: [sql.Int, u.id] });
    delete u.hash;
    return u;
  },

  async checkPassword(id, password) {
    const r = await query('SELECT PasswordHash AS hash FROM dbo.Users WHERE Id = @id', { id: [sql.Int, id] });
    return !!r.recordset[0] && bcrypt.compare(password, r.recordset[0].hash);
  },

  async create({ nom, login, password, role }) {
    const hash = await bcrypt.hash(password, 10);
    const r = await query(`
      INSERT dbo.Users (Nom, Login, PasswordHash, Role) OUTPUT INSERTED.Id AS id
      VALUES (@nom, @login, @hash, @role)`, {
      nom: [sql.NVarChar(100), nom], login: [sql.NVarChar(50), login],
      hash: [sql.NVarChar(100), hash], role: [sql.NVarChar(20), role],
    });
    return User.findById(r.recordset[0].id);
  },

  async update(id, { nom, login, role, actif }) {
    const r = await query('UPDATE dbo.Users SET Nom = @nom, Login = @login, Role = @role, Actif = @actif WHERE Id = @id', {
      id: [sql.Int, id], nom: [sql.NVarChar(100), nom], login: [sql.NVarChar(50), login],
      role: [sql.NVarChar(20), role], actif: [sql.Bit, actif],
    });
    return r.rowsAffected[0] > 0 ? User.findById(id) : null;
  },

  async setPassword(id, password) {
    const hash = await bcrypt.hash(password, 10);
    const r = await query('UPDATE dbo.Users SET PasswordHash = @hash WHERE Id = @id',
      { id: [sql.Int, id], hash: [sql.NVarChar(100), hash] });
    return r.rowsAffected[0] > 0;
  },

  async countActiveAdmins(exceptId = 0) {
    const r = await query("SELECT COUNT(*) AS n FROM dbo.Users WHERE Role = N'admin' AND Actif = 1 AND Id <> @id",
      { id: [sql.Int, exceptId] });
    return r.recordset[0].n;
  },
};

module.exports = User;
