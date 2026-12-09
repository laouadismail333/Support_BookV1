const { sql, query } = require('../config/db');

/**
 * Statistiques du dashboard en un seul aller-retour SQL.
 * - from / to : période (sur DateDebut)
 * - userId    : null = toute l'équipe, sinon interventions de ce consultant
 * - meId      : utilisateur connecté (compétences, formation et planning du jour sont personnels)
 */
async function dashboard({ from, to, userId, meId }) {
  const W = `(@from IS NULL OR i.DateDebut >= @from) AND (@to IS NULL OR i.DateDebut <= @to)
             AND (@userId IS NULL OR i.UserId = @userId)`;
  const r = await query(`
    -- 0. KPIs
    SELECT COUNT(*) AS total,
           ISNULL(SUM(CASE WHEN Statut = N'Traité'     THEN 1 ELSE 0 END), 0) AS traites,
           ISNULL(SUM(CASE WHEN Statut = N'En cours'   THEN 1 ELSE 0 END), 0) AS enCours,
           ISNULL(SUM(CASE WHEN Statut = N'En attente' THEN 1 ELSE 0 END), 0) AS enAttente,
           ISNULL(SUM(Jours), 0)  AS jours,
           ISNULL(SUM(Heures), 0) AS heures,
           COUNT(DISTINCT ClientId) AS clients
    FROM dbo.Interventions i WHERE ${W};

    -- 1. Par type
    SELECT Type AS type, COUNT(*) AS nb, SUM(Jours) AS jours, ISNULL(SUM(Heures), 0) AS heures
    FROM dbo.Interventions i WHERE ${W} GROUP BY Type;

    -- 2. Jours par mois et par type
    SELECT FORMAT(DateDebut, 'yyyy-MM') AS mois,
           SUM(CASE WHEN Type = N'Intervention'  THEN Jours ELSE 0 END) AS intervention,
           SUM(CASE WHEN Type = N'Support'       THEN Jours ELSE 0 END) AS support,
           SUM(CASE WHEN Type = N'Developpement' THEN Jours ELSE 0 END) AS developpement
    FROM dbo.Interventions i WHERE ${W}
    GROUP BY FORMAT(DateDebut, 'yyyy-MM') ORDER BY mois;

    -- 3. Par statut
    SELECT Statut AS statut, COUNT(*) AS nb FROM dbo.Interventions i WHERE ${W} GROUP BY Statut;

    -- 4. Top clients
    SELECT TOP 8 c.Nom AS client, COUNT(*) AS nb, SUM(i.Jours) AS jours
    FROM dbo.Interventions i JOIN dbo.Clients c ON c.Id = i.ClientId
    WHERE ${W}
    GROUP BY c.Nom ORDER BY jours DESC, nb DESC;

    -- 5. À traiter (toutes périodes, selon le périmètre)
    SELECT TOP 6 i.Id AS id, i.Type AS type, CONVERT(char(10), i.DateDebut, 23) AS dateDebut,
           c.Nom AS client, i.Objet AS objet, i.Statut AS statut, u.Nom AS consultant
    FROM dbo.Interventions i JOIN dbo.Clients c ON c.Id = i.ClientId
    LEFT JOIN dbo.Users u ON u.Id = i.UserId
    WHERE i.Statut <> N'Traité' AND (@userId IS NULL OR i.UserId = @userId)
    ORDER BY i.DateDebut DESC;

    -- 6. Compétences par état (personnel)
    SELECT Etat AS etat, COUNT(*) AS nb FROM dbo.Competences WHERE UserId = @meId GROUP BY Etat;

    -- 7. Compétences par domaine (personnel)
    SELECT Domaine AS domaine,
           SUM(CASE WHEN Etat IN (N'Vu', N'Maîtrisé') THEN 1 ELSE 0 END) AS acquis,
           SUM(CASE WHEN Etat IN (N'Vu', N'Maîtrisé') THEN 0 ELSE 1 END) AS restant
    FROM dbo.Competences WHERE UserId = @meId GROUP BY Domaine ORDER BY MIN(Ordre);

    -- 8. Formation par formateur (personnel)
    SELECT Formateur AS formateur, COUNT(*) AS seances, ISNULL(SUM(DureeHeures), 0) AS heures
    FROM dbo.SeancesFormation WHERE UserId = @meId GROUP BY Formateur ORDER BY seances DESC;

    -- 9. Planning du jour (personnel)
    SELECT Id AS id, Titre AS titre, CONVERT(char(16), Debut, 126) AS debut, CONVERT(char(16), Fin, 126) AS fin,
           JourneeEntiere AS journeeEntiere, Categorie AS categorie, Client AS client, Statut AS statut
    FROM dbo.Planning
    WHERE UserId = @meId
      AND Debut < DATEADD(DAY, 1, CAST(CAST(SYSDATETIME() AS date) AS datetime2(0)))
      AND Fin   > CAST(CAST(SYSDATETIME() AS date) AS datetime2(0))
    ORDER BY JourneeEntiere DESC, Debut;
  `, {
    from:   [sql.Date, from || null],
    to:     [sql.Date, to || null],
    userId: [sql.Int, userId || null],
    meId:   [sql.Int, meId],
  });

  const [kpis, parType, parMois, parStatut, topClients, aTraiter, compEtat, compDomaine, formation, aujourdhui] = r.recordsets;
  return {
    kpis: kpis[0], parType, parMois, parStatut, topClients, aTraiter,
    competences: { parEtat: compEtat, parDomaine: compDomaine },
    formation, aujourdhui,
  };
}

module.exports = { dashboard };
