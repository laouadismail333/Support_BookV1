const { sql, query, transaction } = require('../config/db');
const Client = require('./clientModel');

const SELECT = `
  SELECT i.Id AS id, i.Type AS type,
         CONVERT(char(10), i.DateDebut, 23) AS dateDebut,
         CONVERT(char(10), i.DateFin, 23)   AS dateFin,
         i.ClientId AS clientId, c.Nom AS client,
         i.Objet AS objet, i.Contact AS contact, i.Statut AS statut,
         i.Jours AS jours, i.Heures AS heures,
         i.UserId AS userId, u.Nom AS consultant,
         (SELECT COUNT(*) FROM dbo.Solutions s WHERE s.InterventionId = i.Id) AS nbSolutions,
         i.CreatedAt AS createdAt, i.UpdatedAt AS updatedAt
  FROM dbo.Interventions i
  JOIN dbo.Clients c ON c.Id = i.ClientId
  LEFT JOIN dbo.Users u ON u.Id = i.UserId`;

const params = (d, clientId) => ({
  type:      [sql.NVarChar(20), d.type],
  dateDebut: [sql.Date, d.dateDebut],
  dateFin:   [sql.Date, d.dateFin],
  clientId:  [sql.Int, clientId],
  objet:     [sql.NVarChar(500), d.objet],
  contact:   [sql.NVarChar(100), d.contact],
  statut:    [sql.NVarChar(20), d.statut],
  jours:     [sql.Decimal(5, 2), d.jours],
  heures:    [sql.Decimal(6, 2), d.heures],
});

const Intervention = {
  /** Filtres : type, statut, clientId, userId (mes interventions), q (recherche), from, to (AAAA-MM-JJ) */
  async findAll(f = {}) {
    const r = await query(`${SELECT}
      WHERE (@type IS NULL OR i.Type = @type)
        AND (@statut IS NULL OR i.Statut = @statut)
        AND (@clientId IS NULL OR i.ClientId = @clientId)
        AND (@userId IS NULL OR i.UserId = @userId)
        AND (@from IS NULL OR i.DateDebut >= @from)
        AND (@to IS NULL OR i.DateDebut <= @to)
        AND (@q IS NULL OR i.Objet LIKE @q OR c.Nom LIKE @q OR i.Contact LIKE @q)
      ORDER BY i.DateDebut DESC, i.Id DESC`, {
      type:     [sql.NVarChar(20), f.type || null],
      statut:   [sql.NVarChar(20), f.statut || null],
      clientId: [sql.Int, f.clientId ? Number(f.clientId) : null],
      userId:   [sql.Int, f.userId ? Number(f.userId) : null],
      from:     [sql.Date, f.from || null],
      to:       [sql.Date, f.to || null],
      q:        [sql.NVarChar(200), f.q ? `%${f.q}%` : null],
    });
    return r.recordset;
  },

  async findById(id) {
    const r = await query(`${SELECT} WHERE i.Id = @id`, { id: [sql.Int, id] });
    return r.recordset[0] || null;
  },

  /** userId = consultant qui réalise l'intervention */
  async create(data, userId) {
    const id = await transaction(async (tx) => {
      const clientId = await Client.getOrCreate(data.client, tx);
      const r = await query(`
        INSERT dbo.Interventions (Type, DateDebut, DateFin, ClientId, Objet, Contact, Statut, Jours, Heures, UserId)
        OUTPUT INSERTED.Id AS id
        VALUES (@type, @dateDebut, @dateFin, @clientId, @objet, @contact, @statut, @jours, @heures, @userId)`,
        { ...params(data, clientId), userId: [sql.Int, userId] }, tx);
      return r.recordset[0].id;
    });
    return Intervention.findById(id);
  },

  async update(id, data) {
    const found = await transaction(async (tx) => {
      const clientId = await Client.getOrCreate(data.client, tx);
      const r = await query(`
        UPDATE dbo.Interventions
        SET Type = @type, DateDebut = @dateDebut, DateFin = @dateFin, ClientId = @clientId,
            Objet = @objet, Contact = @contact, Statut = @statut, Jours = @jours, Heures = @heures,
            UpdatedAt = SYSDATETIME()
        WHERE Id = @id`, { ...params(data, clientId), id: [sql.Int, id] }, tx);
      return r.rowsAffected[0] > 0;
    });
    return found ? Intervention.findById(id) : null;
  },

  async updateStatut(id, statut) {
    const r = await query('UPDATE dbo.Interventions SET Statut = @statut, UpdatedAt = SYSDATETIME() WHERE Id = @id',
      { id: [sql.Int, id], statut: [sql.NVarChar(20), statut] });
    return r.rowsAffected[0] > 0 ? Intervention.findById(id) : null;
  },

  async remove(id) {
    const r = await query(`
      DELETE dbo.Timers WHERE InterventionId = @id;
      DELETE dbo.Interventions WHERE Id = @id;`, { id: [sql.Int, id] });
    return r.rowsAffected[1] > 0;   // [0] = chronomètres, [1] = intervention
  },
};

module.exports = Intervention;
