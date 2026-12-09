const crypto = require('crypto');
const { sql, query } = require('./db');
const User = require('../models/userModel');

const OWNED_TABLES = ['Interventions', 'Planning', 'Solutions', 'Competences', 'SeancesFormation', 'PlanFormation'];

/**
 * Au démarrage : si aucun utilisateur n'existe, crée le compte admin (.env)
 * et lui rattache toutes les données existantes (créées avant le multi-utilisateurs).
 */
async function bootstrap() {
  const exists = await query("SELECT OBJECT_ID(N'dbo.Users', N'U') AS id");
  if (!exists.recordset[0].id) {
    console.error('✖ Table dbo.Users absente : exécutez database\\05_multi_users.sql dans SSMS.');
    return;
  }

  const n = (await query('SELECT COUNT(*) AS n FROM dbo.Users')).recordset[0].n;
  if (n > 0) return;

  const login = process.env.ADMIN_LOGIN || 'admin';
  let password = process.env.ADMIN_PASSWORD;
  const generated = !password;
  if (generated) password = crypto.randomBytes(6).toString('base64url');

  const admin = await User.create({ nom: process.env.ADMIN_NOM || 'Administrateur', login, password, role: 'admin' });
  for (const t of OWNED_TABLES) {
    await query(`UPDATE dbo.${t} SET UserId = @id WHERE UserId IS NULL`, { id: [sql.Int, admin.id] });
  }

  console.log(`✔ Compte admin créé : ${login}${generated ? `  /  mot de passe : ${password}  (notez-le, il ne sera plus affiché)` : ''}`);
  console.log('✔ Données existantes rattachées à ce compte.');
}

module.exports = bootstrap;
