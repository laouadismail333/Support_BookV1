const sql = require('mssql');

const config = {
  server: process.env.DB_SERVER || 'localhost',
  database: process.env.DB_NAME || 'SupportBook',
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  options: { encrypt: false, trustServerCertificate: true },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
};
if (process.env.DB_INSTANCE) config.options.instanceName = process.env.DB_INSTANCE;
else config.port = Number(process.env.DB_PORT) || 1433;

let poolPromise = null;

/** Pool partagé, créé au premier appel (réessaie si la connexion a échoué). */
function getPool() {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool(config).connect().catch((err) => {
      poolPromise = null;
      throw err;
    });
  }
  return poolPromise;
}

/**
 * Exécute une requête paramétrée.
 * @param {string} text   SQL
 * @param {object} params { nom: [sql.Type, valeur] }
 * @param {sql.Transaction} [tx]
 */
async function query(text, params = {}, tx) {
  const request = tx ? new sql.Request(tx) : (await getPool()).request();
  for (const [name, [type, value]] of Object.entries(params)) request.input(name, type, value);
  return request.query(text);
}

/** Exécute fn(tx) dans une transaction (commit / rollback automatiques). */
async function transaction(fn) {
  const tx = new sql.Transaction(await getPool());
  await tx.begin();
  try {
    const result = await fn(tx);
    await tx.commit();
    return result;
  } catch (err) {
    await tx.rollback().catch(() => {});
    throw err;
  }
}

module.exports = { sql, getPool, query, transaction };
