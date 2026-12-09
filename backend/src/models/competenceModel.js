const { sql, query } = require('../config/db');

const SELECT = `
  SELECT Id AS id, Domaine AS domaine, Sujet AS sujet, Etat AS etat,
         Commentaire AS commentaire, Ordre AS ordre, UpdatedAt AS updatedAt
  FROM dbo.Competences`;

const params = (d) => ({
  domaine:     [sql.NVarChar(100), d.domaine],
  sujet:       [sql.NVarChar(400), d.sujet],
  etat:        [sql.NVarChar(20), d.etat],
  commentaire: [sql.NVarChar(sql.MAX), d.commentaire],
});
const me = (userId) => ({ userId: [sql.Int, userId] });

/** Toutes les requêtes sont limitées aux compétences de l'utilisateur connecté. */
const Competence = {
  async findAll(userId, { etat, domaine } = {}) {
    const r = await query(`${SELECT}
      WHERE UserId = @userId
        AND (@etat IS NULL OR Etat = @etat) AND (@domaine IS NULL OR Domaine = @domaine)
      ORDER BY Ordre, Id`, {
      ...me(userId),
      etat:    [sql.NVarChar(20), etat || null],
      domaine: [sql.NVarChar(100), domaine || null],
    });
    return r.recordset;
  },

  async findById(userId, id) {
    const r = await query(`${SELECT} WHERE Id = @id AND UserId = @userId`, { ...me(userId), id: [sql.Int, id] });
    return r.recordset[0] || null;
  },

  /** Compteurs pour les cartes en haut de page */
  async summary(userId) {
    const r = await query(`
      SELECT COUNT(*) AS total,
             ISNULL(SUM(CASE WHEN Etat = N'À voir'   THEN 1 ELSE 0 END), 0) AS aVoir,
             ISNULL(SUM(CASE WHEN Etat = N'En cours' THEN 1 ELSE 0 END), 0) AS enCours,
             ISNULL(SUM(CASE WHEN Etat = N'Vu'       THEN 1 ELSE 0 END), 0) AS vu,
             ISNULL(SUM(CASE WHEN Etat = N'Maîtrisé' THEN 1 ELSE 0 END), 0) AS maitrise
      FROM dbo.Competences WHERE UserId = @userId`, me(userId));
    const s = r.recordset[0];
    return { ...s, pctAcquis: s.total ? Math.round(((s.vu + s.maitrise) * 100) / s.total) : 0 };
  },

  async create(userId, data) {
    const r = await query(`
      INSERT dbo.Competences (Domaine, Sujet, Etat, Commentaire, Ordre, UserId) OUTPUT INSERTED.Id AS id
      VALUES (@domaine, @sujet, @etat, @commentaire,
              (SELECT ISNULL(MAX(Ordre), 0) + 1 FROM dbo.Competences WHERE UserId = @userId), @userId)`,
      { ...params(data), ...me(userId) });
    return Competence.findById(userId, r.recordset[0].id);
  },

  async update(userId, id, data) {
    const r = await query(`
      UPDATE dbo.Competences SET Domaine = @domaine, Sujet = @sujet, Etat = @etat,
             Commentaire = @commentaire, UpdatedAt = SYSDATETIME()
      WHERE Id = @id AND UserId = @userId`, { ...params(data), ...me(userId), id: [sql.Int, id] });
    return r.rowsAffected[0] > 0 ? Competence.findById(userId, id) : null;
  },

  async updateEtat(userId, id, etat) {
    const r = await query('UPDATE dbo.Competences SET Etat = @etat, UpdatedAt = SYSDATETIME() WHERE Id = @id AND UserId = @userId',
      { ...me(userId), id: [sql.Int, id], etat: [sql.NVarChar(20), etat] });
    return r.rowsAffected[0] > 0 ? Competence.findById(userId, id) : null;
  },

  async remove(userId, id) {
    const r = await query('DELETE dbo.Competences WHERE Id = @id AND UserId = @userId', { ...me(userId), id: [sql.Int, id] });
    return r.rowsAffected[0] > 0;
  },
};

module.exports = Competence;
