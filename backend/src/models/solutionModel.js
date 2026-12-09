const { sql, query } = require('../config/db');

const SELECT = `
  SELECT s.Id AS id, s.InterventionId AS interventionId,
         s.Probleme AS probleme, s.Solution AS solution, s.Tags AS tags, s.CreatedAt AS createdAt,
         i.Type AS type, i.Objet AS objet, c.Nom AS client,
         s.UserId AS userId, u.Nom AS auteur
  FROM dbo.Solutions s
  JOIN dbo.Interventions i ON i.Id = s.InterventionId
  JOIN dbo.Clients c ON c.Id = i.ClientId
  LEFT JOIN dbo.Users u ON u.Id = s.UserId`;

const params = (d) => ({
  probleme: [sql.NVarChar(sql.MAX), d.probleme],
  solution: [sql.NVarChar(sql.MAX), d.solution],
  tags:     [sql.NVarChar(200), d.tags],
});

const Solution = {
  /** Base de connaissance : recherche plein texte simple (q) */
  async findAll({ q } = {}) {
    const r = await query(`${SELECT}
      WHERE @q IS NULL OR s.Probleme LIKE @q OR s.Solution LIKE @q OR s.Tags LIKE @q OR i.Objet LIKE @q OR c.Nom LIKE @q
      ORDER BY s.CreatedAt DESC`, { q: [sql.NVarChar(200), q ? `%${q}%` : null] });
    return r.recordset;
  },

  async findByIntervention(interventionId) {
    const r = await query(`${SELECT} WHERE s.InterventionId = @id ORDER BY s.CreatedAt DESC`,
      { id: [sql.Int, interventionId] });
    return r.recordset;
  },

  async findById(id) {
    const r = await query(`${SELECT} WHERE s.Id = @id`, { id: [sql.Int, id] });
    return r.recordset[0] || null;
  },

  async create(interventionId, data, userId) {
    const r = await query(`
      INSERT dbo.Solutions (InterventionId, Probleme, Solution, Tags, UserId) OUTPUT INSERTED.Id AS id
      VALUES (@interventionId, @probleme, @solution, @tags, @userId)`,
      { ...params(data), interventionId: [sql.Int, interventionId], userId: [sql.Int, userId] });
    return Solution.findById(r.recordset[0].id);
  },

  async update(id, data) {
    const r = await query('UPDATE dbo.Solutions SET Probleme = @probleme, Solution = @solution, Tags = @tags WHERE Id = @id',
      { ...params(data), id: [sql.Int, id] });
    return r.rowsAffected[0] > 0 ? Solution.findById(id) : null;
  },

  async remove(id) {
    const r = await query('DELETE dbo.Solutions WHERE Id = @id', { id: [sql.Int, id] });
    return r.rowsAffected[0] > 0;
  },
};

module.exports = Solution;
