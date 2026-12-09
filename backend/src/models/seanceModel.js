const { sql, query } = require('../config/db');

const SELECT = `
  SELECT Id AS id, CONVERT(char(10), DateSeance, 23) AS dateSeance, Sujet AS sujet,
         Categorie AS categorie, Formateur AS formateur, DureeHeures AS dureeHeures,
         Details AS details, CreatedAt AS createdAt
  FROM dbo.SeancesFormation`;

const params = (d) => ({
  dateSeance:  [sql.Date, d.dateSeance],
  sujet:       [sql.NVarChar(400), d.sujet],
  categorie:   [sql.NVarChar(100), d.categorie],
  formateur:   [sql.NVarChar(100), d.formateur],
  dureeHeures: [sql.Decimal(5, 2), d.dureeHeures],
  details:     [sql.NVarChar(sql.MAX), d.details],
});
const me = (userId) => ({ userId: [sql.Int, userId] });

/** Journal des séances : limité à l'utilisateur connecté. */
const Seance = {
  /** Filtres : formateur, categorie, from, to */
  async findAll(userId, f = {}) {
    const r = await query(`${SELECT}
      WHERE UserId = @userId
        AND (@formateur IS NULL OR Formateur = @formateur)
        AND (@categorie IS NULL OR Categorie = @categorie)
        AND (@from IS NULL OR DateSeance >= @from)
        AND (@to IS NULL OR DateSeance <= @to)
      ORDER BY DateSeance DESC, Id`, {
      ...me(userId),
      formateur: [sql.NVarChar(100), f.formateur || null],
      categorie: [sql.NVarChar(100), f.categorie || null],
      from:      [sql.Date, f.from || null],
      to:        [sql.Date, f.to || null],
    });
    return r.recordset;
  },

  async findById(userId, id) {
    const r = await query(`${SELECT} WHERE Id = @id AND UserId = @userId`, { ...me(userId), id: [sql.Int, id] });
    return r.recordset[0] || null;
  },

  async create(userId, data) {
    const r = await query(`
      INSERT dbo.SeancesFormation (DateSeance, Sujet, Categorie, Formateur, DureeHeures, Details, UserId)
      OUTPUT INSERTED.Id AS id
      VALUES (@dateSeance, @sujet, @categorie, @formateur, @dureeHeures, @details, @userId)`,
      { ...params(data), ...me(userId) });
    return Seance.findById(userId, r.recordset[0].id);
  },

  async update(userId, id, data) {
    const r = await query(`
      UPDATE dbo.SeancesFormation SET DateSeance = @dateSeance, Sujet = @sujet, Categorie = @categorie,
             Formateur = @formateur, DureeHeures = @dureeHeures, Details = @details
      WHERE Id = @id AND UserId = @userId`, { ...params(data), ...me(userId), id: [sql.Int, id] });
    return r.rowsAffected[0] > 0 ? Seance.findById(userId, id) : null;
  },

  async remove(userId, id) {
    const r = await query('DELETE dbo.SeancesFormation WHERE Id = @id AND UserId = @userId', { ...me(userId), id: [sql.Int, id] });
    return r.rowsAffected[0] > 0;
  },
};

module.exports = Seance;
