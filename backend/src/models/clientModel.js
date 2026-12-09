const { sql, query } = require('../config/db');

const SELECT = `
  SELECT c.Id AS id, c.Nom AS nom, c.CreatedAt AS createdAt,
         COUNT(i.Id) AS nbInterventions,
         ISNULL(SUM(i.Jours), 0) AS totalJours,
         ISNULL(SUM(i.Heures), 0) AS totalHeures,
         CONVERT(char(10), MAX(i.DateDebut), 23) AS derniereIntervention
  FROM dbo.Clients c
  LEFT JOIN dbo.Interventions i ON i.ClientId = c.Id`;
const GROUP = ' GROUP BY c.Id, c.Nom, c.CreatedAt';

module.exports = {
  async findAll() {
    const r = await query(`${SELECT}${GROUP} ORDER BY c.Nom`);
    return r.recordset;
  },

  async findById(id) {
    const r = await query(`${SELECT} WHERE c.Id = @id${GROUP}`, { id: [sql.Int, id] });
    return r.recordset[0] || null;
  },

  async create({ nom }) {
    const r = await query('INSERT dbo.Clients (Nom) OUTPUT INSERTED.Id AS id VALUES (@nom)',
      { nom: [sql.NVarChar(100), nom] });
    return r.recordset[0].id;
  },

  async update(id, { nom }) {
    const r = await query('UPDATE dbo.Clients SET Nom = @nom WHERE Id = @id',
      { id: [sql.Int, id], nom: [sql.NVarChar(100), nom] });
    return r.rowsAffected[0] > 0;
  },

  async remove(id) {
    const r = await query('DELETE dbo.Clients WHERE Id = @id', { id: [sql.Int, id] });
    return r.rowsAffected[0] > 0;
  },

  /** Retourne l'Id du client, le crée s'il n'existe pas (dans la transaction fournie). */
  async getOrCreate(nom, tx) {
    const r = await query(`
      DECLARE @id INT = (SELECT Id FROM dbo.Clients WITH (UPDLOCK, HOLDLOCK) WHERE Nom = @nom);
      IF @id IS NULL BEGIN INSERT dbo.Clients (Nom) VALUES (@nom); SET @id = SCOPE_IDENTITY(); END
      SELECT @id AS id;`, { nom: [sql.NVarChar(100), nom] }, tx);
    return r.recordset[0].id;
  },
};
