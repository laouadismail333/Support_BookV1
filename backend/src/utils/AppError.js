class AppError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** Convertit :id en entier valide, sinon 400. */
function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) throw new AppError(400, 'Identifiant invalide');
  return id;
}

/** Lance un 404 si l'objet est vide. */
function orNotFound(entity, label) {
  if (!entity) throw new AppError(404, `${label} introuvable`);
  return entity;
}

module.exports = { AppError, parseId, orNotFound };
