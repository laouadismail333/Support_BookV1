const { sql, query } = require('../config/db');

const FICHE = `
  SELECT f.ClientId AS clientId, f.VersionSage AS versionSage, f.Modules AS modules, f.Serveur AS serveur,
         f.InstanceSQL AS instanceSQL, f.BasesDonnees AS basesDonnees, f.Licence AS licence,
         f.AccesType AS accesType, f.AccesDetails AS accesDetails, f.Notes AS notes,
         f.UpdatedAt AS updatedAt, u.Nom AS updatedBy
  FROM dbo.ClientFiche f LEFT JOIN dbo.Users u ON u.Id = f.UpdatedBy`;

const CONTACT = `SELECT Id AS id, ClientId AS clientId, Nom AS nom, Fonction AS fonction,
                        Telephone AS telephone, Email AS email, Notes AS notes
                 FROM dbo.ClientContacts`;

const ficheParams = (d) => ({
  versionSage:  [sql.NVarChar(100), d.versionSage],
  modules:      [sql.NVarChar(300), d.modules],
  serveur:      [sql.NVarChar(100), d.serveur],
  instanceSQL:  [sql.NVarChar(100), d.instanceSQL],
  basesDonnees: [sql.NVarChar(500), d.basesDonnees],
  licence:      [sql.NVarChar(300), d.licence],
  accesType:    [sql.NVarChar(50), d.accesType],
  accesDetails: [sql.NVarChar(500), d.accesDetails],
  notes:        [sql.NVarChar(sql.MAX), d.notes],
});
const contactParams = (d) => ({
  nom:       [sql.NVarChar(100), d.nom],
  fonction:  [sql.NVarChar(100), d.fonction],
  telephone: [sql.NVarChar(50), d.telephone],
  email:     [sql.NVarChar(150), d.email],
  notes:     [sql.NVarChar(300), d.notes],
});

const ClientFiche = {
  /** Fiche + contacts + 10 dernières interventions, en un seul aller-retour */
  async get(clientId) {
    const r = await query(`
      ${FICHE} WHERE f.ClientId = @id;
      ${CONTACT} WHERE ClientId = @id ORDER BY Nom;
      SELECT TOP 10 i.Id AS id, i.Type AS type, CONVERT(char(10), i.DateDebut, 23) AS dateDebut,
             i.Objet AS objet, i.Statut AS statut, i.Heures AS heures, u.Nom AS consultant,
             (SELECT COUNT(*) FROM dbo.Solutions s WHERE s.InterventionId = i.Id) AS nbSolutions
      FROM dbo.Interventions i LEFT JOIN dbo.Users u ON u.Id = i.UserId
      WHERE i.ClientId = @id ORDER BY i.DateDebut DESC, i.Id DESC;`, { id: [sql.Int, clientId] });
    const [fiche, contacts, interventions] = r.recordsets;
    return { fiche: fiche[0] || null, contacts, interventions };
  },

  async upsert(clientId, data, userId) {
    await query(`
      IF EXISTS (SELECT 1 FROM dbo.ClientFiche WHERE ClientId = @clientId)
        UPDATE dbo.ClientFiche
        SET VersionSage = @versionSage, Modules = @modules, Serveur = @serveur, InstanceSQL = @instanceSQL,
            BasesDonnees = @basesDonnees, Licence = @licence, AccesType = @accesType,
            AccesDetails = @accesDetails, Notes = @notes, UpdatedAt = SYSDATETIME(), UpdatedBy = @userId
        WHERE ClientId = @clientId;
      ELSE
        INSERT dbo.ClientFiche (ClientId, VersionSage, Modules, Serveur, InstanceSQL, BasesDonnees,
                                Licence, AccesType, AccesDetails, Notes, UpdatedAt, UpdatedBy)
        VALUES (@clientId, @versionSage, @modules, @serveur, @instanceSQL, @basesDonnees,
                @licence, @accesType, @accesDetails, @notes, SYSDATETIME(), @userId);`,
      { ...ficheParams(data), clientId: [sql.Int, clientId], userId: [sql.Int, userId] });
    return (await query(`${FICHE} WHERE f.ClientId = @id`, { id: [sql.Int, clientId] })).recordset[0];
  },

  async addContact(clientId, data) {
    const r = await query(`
      INSERT dbo.ClientContacts (ClientId, Nom, Fonction, Telephone, Email, Notes) OUTPUT INSERTED.Id AS id
      VALUES (@clientId, @nom, @fonction, @telephone, @email, @notes)`,
      { ...contactParams(data), clientId: [sql.Int, clientId] });
    return (await query(`${CONTACT} WHERE Id = @id`, { id: [sql.Int, r.recordset[0].id] })).recordset[0];
  },

  async updateContact(clientId, id, data) {
    const r = await query(`
      UPDATE dbo.ClientContacts SET Nom = @nom, Fonction = @fonction, Telephone = @telephone, Email = @email, Notes = @notes
      WHERE Id = @id AND ClientId = @clientId`,
      { ...contactParams(data), id: [sql.Int, id], clientId: [sql.Int, clientId] });
    if (!r.rowsAffected[0]) return null;
    return (await query(`${CONTACT} WHERE Id = @id`, { id: [sql.Int, id] })).recordset[0];
  },

  async removeContact(clientId, id) {
    const r = await query('DELETE dbo.ClientContacts WHERE Id = @id AND ClientId = @clientId',
      { id: [sql.Int, id], clientId: [sql.Int, clientId] });
    return r.rowsAffected[0] > 0;
  },
};

module.exports = ClientFiche;
