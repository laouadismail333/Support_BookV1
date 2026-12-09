const { sql, query } = require('../config/db');

const SELECT = `SELECT TOP 1 Id AS id, Formateur AS formateur, Consultant AS consultant, Responsable AS responsable
                FROM dbo.PlanFormation WHERE UserId = @userId ORDER BY Id DESC`;

/** Un plan de formation par utilisateur. */
module.exports = {
  async get(userId) {
    const r = await query(SELECT, { userId: [sql.Int, userId] });
    return r.recordset[0] || null;
  },

  async upsert(userId, { formateur, consultant, responsable }) {
    await query(`
      DECLARE @id INT = (SELECT TOP 1 Id FROM dbo.PlanFormation WHERE UserId = @userId ORDER BY Id DESC);
      IF @id IS NULL
        INSERT dbo.PlanFormation (Formateur, Consultant, Responsable, UserId) VALUES (@formateur, @consultant, @responsable, @userId);
      ELSE
        UPDATE dbo.PlanFormation SET Formateur = @formateur, Consultant = @consultant, Responsable = @responsable WHERE Id = @id;`, {
      userId:      [sql.Int, userId],
      formateur:   [sql.NVarChar(100), formateur],
      consultant:  [sql.NVarChar(100), consultant],
      responsable: [sql.NVarChar(100), responsable],
    });
    return (await query(SELECT, { userId: [sql.Int, userId] })).recordset[0];
  },
};
