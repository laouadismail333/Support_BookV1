require('dotenv').config();
const os = require('os');
const app = require('./src/app');
const { getPool } = require('./src/config/db');
const bootstrap = require('./src/config/bootstrap');

const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';   // 0.0.0.0 = accessible depuis le réseau

if (!process.env.JWT_SECRET) {
  console.error('✖ JWT_SECRET manquant dans .env (voir DEPLOIEMENT.md).');
  process.exit(1);
}

app.listen(PORT, HOST, async () => {
  console.log(`API SupportBook → http://localhost:${PORT}/api`);
  if (app.locals.frontend) {
    const ips = Object.values(os.networkInterfaces()).flat()
      .filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
    console.log(`Application    → http://localhost:${PORT}`);
    ips.forEach((ip) => console.log(`Réseau         → http://${ip}:${PORT}`));
  } else {
    console.log('(Frontend non compilé : lancez "npm run build" dans le dossier frontend pour le servir ici.)');
  }

  try {
    await getPool();
    console.log('✔ Connecté à SQL Server');
    await bootstrap();
  } catch (e) {
    console.error('✖ Connexion SQL échouée :', e.message);
  }
});
