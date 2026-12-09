const { sql, query } = require('../config/db');

// Les dates circulent en texte local 'AAAA-MM-JJTHH:mm' (pas de conversion de fuseau)
const SELECT = `
  SELECT p.Id AS id, p.Titre AS titre,
         CONVERT(char(16), p.Debut, 126) AS debut,
         CONVERT(char(16), p.Fin, 126)   AS fin,
         p.JourneeEntiere AS journeeEntiere, p.Categorie AS categorie, p.Client AS client,
         p.Statut AS statut, p.Notes AS notes, p.InterventionId AS interventionId,
         p.TempsPasseMin AS tempsPasseMin, p.UserId AS userId,
         p.CreatedAt AS createdAt, p.UpdatedAt AS updatedAt
  FROM dbo.Planning p`;

/** Normalise une date / date-heure en 'AAAA-MM-JJTHH:mm:ss' (format accepté par CONVERT 126) */
const iso = (v) => {
  if (!v) return null;
  const s = String(v).replace(' ', 'T').slice(0, 19);
  if (s.length === 10) return `${s}T00:00:00`;
  if (s.length === 16) return `${s}:00`;
  return s;
};

const params = (d) => ({
  titre:          [sql.NVarChar(200), d.titre],
  debut:          [sql.NVarChar(19), d.debut],
  fin:            [sql.NVarChar(19), d.fin],
  journeeEntiere: [sql.Bit, d.journeeEntiere],
  categorie:      [sql.NVarChar(30), d.categorie],
  client:         [sql.NVarChar(100), d.client],
  statut:         [sql.NVarChar(20), d.statut],
  notes:          [sql.NVarChar(sql.MAX), d.notes],
});

const me = (userId) => ({ userId: [sql.Int, userId] });

/** Planning privé : toutes les requêtes sont limitées à l'utilisateur connecté. */
const Planning = {
  /** Tâches qui chevauchent la période [from, to[ */
  async findAll(userId, { from, to, categorie, statut } = {}) {
    const r = await query(`${SELECT}
      WHERE p.UserId = @userId
        AND (@from IS NULL OR p.Fin > CONVERT(datetime2(0), @from, 126))
        AND (@to   IS NULL OR p.Debut < CONVERT(datetime2(0), @to, 126))
        AND (@categorie IS NULL OR p.Categorie = @categorie)
        AND (@statut IS NULL OR p.Statut = @statut)
      ORDER BY p.Debut, p.Id`, {
      ...me(userId),
      from:      [sql.NVarChar(19), iso(from)],
      to:        [sql.NVarChar(19), iso(to)],
      categorie: [sql.NVarChar(30), categorie || null],
      statut:    [sql.NVarChar(20), statut || null],
    });
    return r.recordset;
  },

  async findById(userId, id) {
    const r = await query(`${SELECT} WHERE p.Id = @id AND p.UserId = @userId`, { ...me(userId), id: [sql.Int, id] });
    return r.recordset[0] || null;
  },

  async create(userId, data) {
    const r = await query(`
      INSERT dbo.Planning (Titre, Debut, Fin, JourneeEntiere, Categorie, Client, Statut, Notes, UserId)
      OUTPUT INSERTED.Id AS id
      VALUES (@titre, CONVERT(datetime2(0), @debut, 126), CONVERT(datetime2(0), @fin, 126),
              @journeeEntiere, @categorie, @client, @statut, @notes, @userId)`, { ...params(data), ...me(userId) });
    return Planning.findById(userId, r.recordset[0].id);
  },

  async update(userId, id, data) {
    const r = await query(`
      UPDATE dbo.Planning
      SET Titre = @titre, Debut = CONVERT(datetime2(0), @debut, 126), Fin = CONVERT(datetime2(0), @fin, 126),
          JourneeEntiere = @journeeEntiere, Categorie = @categorie, Client = @client,
          Statut = @statut, Notes = @notes, UpdatedAt = SYSDATETIME()
      WHERE Id = @id AND UserId = @userId`, { ...params(data), ...me(userId), id: [sql.Int, id] });
    return r.rowsAffected[0] > 0 ? Planning.findById(userId, id) : null;
  },

  /** Glisser-déposer / redimensionner dans le calendrier */
  async move(userId, id, { debut, fin, journeeEntiere }) {
    const r = await query(`
      UPDATE dbo.Planning
      SET Debut = CONVERT(datetime2(0), @debut, 126), Fin = CONVERT(datetime2(0), @fin, 126),
          JourneeEntiere = @journeeEntiere, UpdatedAt = SYSDATETIME()
      WHERE Id = @id AND UserId = @userId`, {
      ...me(userId), id: [sql.Int, id], debut: [sql.NVarChar(19), debut], fin: [sql.NVarChar(19), fin],
      journeeEntiere: [sql.Bit, journeeEntiere],
    });
    return r.rowsAffected[0] > 0 ? Planning.findById(userId, id) : null;
  },

  async updateStatut(userId, id, statut) {
    const r = await query('UPDATE dbo.Planning SET Statut = @statut, UpdatedAt = SYSDATETIME() WHERE Id = @id AND UserId = @userId',
      { ...me(userId), id: [sql.Int, id], statut: [sql.NVarChar(20), statut] });
    return r.rowsAffected[0] > 0 ? Planning.findById(userId, id) : null;
  },

  async linkIntervention(userId, id, interventionId) {
    await query('UPDATE dbo.Planning SET InterventionId = @iid, UpdatedAt = SYSDATETIME() WHERE Id = @id AND UserId = @userId',
      { ...me(userId), id: [sql.Int, id], iid: [sql.Int, interventionId] });
    return Planning.findById(userId, id);
  },

  async remove(userId, id) {
    const r = await query(`
      DELETE dbo.Timers WHERE PlanningId = @id AND UserId = @userId;
      DELETE dbo.Planning WHERE Id = @id AND UserId = @userId;`, { ...me(userId), id: [sql.Int, id] });
    return r.rowsAffected[1] > 0;   // [0] = chronomètre, [1] = tâche
  },
};

module.exports = Planning;
