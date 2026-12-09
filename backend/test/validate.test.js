const { test } = require('node:test');
const assert = require('node:assert');
const validate = require('../src/middlewares/validate');

// Petit utilitaire : exécute le middleware et renvoie l'erreur (ou null) + le body nettoyé
function run(schema, body) {
  const req = { body };
  let error = null;
  validate(schema)(req, {}, (err) => { error = err || null; });
  return { error, body: req.body };
}

test('champ obligatoire manquant → erreur 400', () => {
  const { error } = run({ nom: { type: 'string', required: true } }, {});
  assert.strictEqual(error.status, 400);
  assert.deepStrictEqual(error.details, ['nom est obligatoire']);
});

test('valeur par défaut appliquée', () => {
  const { error, body } = run({ statut: { type: 'string', default: 'En attente' } }, {});
  assert.strictEqual(error, null);
  assert.strictEqual(body.statut, 'En attente');
});

test('nombre texte converti en nombre', () => {
  const { body } = run({ heures: { type: 'number', min: 0 } }, { heures: '1.5' });
  assert.strictEqual(body.heures, 1.5);
});

test('date au mauvais format refusée', () => {
  const { error } = run({ dateDebut: { type: 'date', required: true } }, { dateDebut: '02/12/2026' });
  assert.strictEqual(error.status, 400);
});

test('valeur hors liste (enum) refusée', () => {
  const { error } = run({ statut: { type: 'string', enum: ['Traité', 'En cours'] } }, { statut: 'Fini' });
  assert.strictEqual(error.status, 400);
});9