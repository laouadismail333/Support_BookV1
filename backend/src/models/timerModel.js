const { sql, query, transaction } = require('../config/db');

const SELECT = `
  SELECT t.UserId AS userId, t.InterventionId AS interventionId, t.PlanningId AS planningId,
         t.Libelle AS libelle, CONVERT(char(19), t.StartedAt, 126) AS startedAt,
         DATEDIFF(SECOND, t.StartedAt, SYSDATETIME()) AS secondes
  FROM dbo.Timers t WHERE t.UserId = @userId`;

/** Minutes → heures arrondies au quart d'heure (minimum 0.25 h) */
const toHeures = (min) => Math.max(0.25, Math.round(min / 15) / 4);

const Timer = {
  async current(userId) {
    return (await query(SELECT, { userId: [sql.Int, userId] })).recordset[0] || null;
  },

  async start(userId, { interventionId = null, planningId = null, libelle }) {
    await query(`
      INSERT dbo.Timers (UserId, InterventionId, PlanningId, Libelle)
      VALUES (@userId, @interventionId, @planningId, @libelle)`, {
      userId: [sql.Int, userId], interventionId: [sql.Int, interventionId],
      planningId: [sql.Int, planningId], libelle: [sql.NVarChar(200), libelle.slice(0, 200)],
    });
    return Timer.current(userId);
  },

  /**
   * Arrête le chronomètre et reporte le temps :
   * intervention → Heures += temps (quart d'heure) ; tâche du planning → TempsPasseMin += minutes.
   */
  async stop(userId) {
    return transaction(async (tx) => {
      const r = await query(`${SELECT}`, { userId: [sql.Int, userId] }, tx);
      const t = r.recordset[0];
      if (!t) return null;

      const minutes = Math.max(1, Math.round(t.secondes / 60));
      if (t.interventionId) {
        await query('UPDATE dbo.Interventions SET Heures = ISNULL(Heures, 0) + @h, UpdatedAt = SYSDATETIME() WHERE Id = @id',
          { id: [sql.Int, t.interventionId], h: [sql.Decimal(6, 2), toHeures(minutes)] }, tx);
      } else {
        await query('UPDATE dbo.Planning SET TempsPasseMin = TempsPasseMin + @m, UpdatedAt = SYSDATETIME() WHERE Id = @id',
          { id: [sql.Int, t.planningId], m: [sql.Int, minutes] }, tx);
      }
      await query('DELETE dbo.Timers WHERE UserId = @userId', { userId: [sql.Int, userId] }, tx);
      return { ...t, minutes, heuresAjoutees: t.interventionId ? toHeures(minutes) : null };
    });
  },

  async cancel(userId) {
    const r = await query('DELETE dbo.Timers WHERE UserId = @userId', { userId: [sql.Int, userId] });
    return r.rowsAffected[0] > 0;
  },
};

module.exports = Timer;
