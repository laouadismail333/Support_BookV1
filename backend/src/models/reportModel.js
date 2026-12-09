const { sql, query } = require('../config/db');

/** Rapport d'activité : lignes + synthèses par client, type et consultant. */
async function activite({ from, to, clientId, userId, type }) {
  const W = `
    WHERE i.DateDebut >= @from AND i.DateDebut <= @to
      AND (@clientId IS NULL OR i.ClientId = @clientId)
      AND (@userId IS NULL OR i.UserId = @userId)
      AND (@type IS NULL OR i.Type = @type)`;
  const FROM = `FROM dbo.Interventions i
    JOIN dbo.Clients c ON c.Id = i.ClientId
    LEFT JOIN dbo.Users u ON u.Id = i.UserId`;

  const r = await query(`
    SELECT CONVERT(char(10), i.DateDebut, 23) AS dateDebut, CONVERT(char(10), i.DateFin, 23) AS dateFin,
           i.Type AS type, c.Nom AS client, u.Nom AS consultant, i.Objet AS objet, i.Contact AS contact,
           i.Statut AS statut, i.Jours AS jours, i.Heures AS heures
    ${FROM} ${W}
    ORDER BY i.DateDebut, c.Nom;

    SELECT c.Nom AS client, COUNT(*) AS nb, SUM(i.Jours) AS jours, ISNULL(SUM(i.Heures), 0) AS heures
    ${FROM} ${W} GROUP BY c.Nom ORDER BY jours DESC, c.Nom;

    SELECT i.Type AS type, COUNT(*) AS nb, SUM(i.Jours) AS jours, ISNULL(SUM(i.Heures), 0) AS heures
    ${FROM} ${W} GROUP BY i.Type ORDER BY i.Type;

    SELECT ISNULL(u.Nom, N'—') AS consultant, COUNT(*) AS nb, SUM(i.Jours) AS jours, ISNULL(SUM(i.Heures), 0) AS heures
    ${FROM} ${W} GROUP BY u.Nom ORDER BY jours DESC;`, {
    from:     [sql.Date, from],
    to:       [sql.Date, to],
    clientId: [sql.Int, clientId ? Number(clientId) : null],
    userId:   [sql.Int, userId ? Number(userId) : null],
    type:     [sql.NVarChar(20), type || null],
  });

  const [lignes, parClient, parType, parConsultant] = r.recordsets;
  const totaux = {
    lignes: lignes.length,
    jours: lignes.reduce((a, l) => a + Number(l.jours || 0), 0),
    heures: lignes.reduce((a, l) => a + Number(l.heures || 0), 0),
  };
  return { periode: { from, to }, lignes, parClient, parType, parConsultant, totaux };
}

module.exports = { activite };
