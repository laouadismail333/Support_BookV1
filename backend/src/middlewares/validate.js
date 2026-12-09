const { AppError } = require('../utils/AppError');

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
// Date + heure locale, sans fuseau : AAAA-MM-JJTHH:mm[:ss]
const isDateTime = (v) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(v) && !Number.isNaN(Date.parse(v));

/**
 * Valide et nettoie req.body selon un schéma :
 * { champ: { type: 'string'|'number'|'int'|'date'|'datetime'|'bool', required, max, min, enum, default } }
 * Les champs absents du schéma sont ignorés.
 */
module.exports = (schema) => (req, res, next) => {
  const errors = [];
  const out = {};
  const body = req.body || {};

  for (const [field, r] of Object.entries(schema)) {
    let v = body[field];
    if (typeof v === 'string') v = v.trim();
    if (v === undefined || v === '') v = null;

    if (v === null) {
      if (r.required) errors.push(`${field} est obligatoire`);
      out[field] = r.default ?? null;
      continue;
    }

    switch (r.type) {
      case 'number':
      case 'int':
        v = Number(v);
        if (Number.isNaN(v) || (r.type === 'int' && !Number.isInteger(v))) errors.push(`${field} doit être un nombre`);
        else if (r.min !== undefined && v < r.min) errors.push(`${field} doit être ≥ ${r.min}`);
        break;
      case 'date':
        if (!isDate(v)) errors.push(`${field} doit être une date AAAA-MM-JJ`);
        break;
      case 'datetime':
        v = String(v).slice(0, 16);
        if (!isDateTime(v)) errors.push(`${field} doit être une date-heure AAAA-MM-JJTHH:mm`);
        else v = `${v}:00`;   // format ISO complet accepté par SQL Server
        break;
      case 'bool':
        v = v === true || v === 'true' || v === 1 || v === '1';
        break;
      default:
        v = String(v);
        if (r.max && v.length > r.max) errors.push(`${field} : ${r.max} caractères maximum`);
        if (r.min && v.length < r.min) errors.push(`${field} : ${r.min} caractères minimum`);
    }
    if (r.enum && !r.enum.includes(v)) errors.push(`${field} doit être : ${r.enum.join(' | ')}`);
    out[field] = v;
  }

  if (errors.length) return next(new AppError(400, 'Données invalides', errors));
  req.body = out;
  next();
};
