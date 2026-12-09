const { AppError } = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(404, `Route introuvable : ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || 500;
  let message = err.message;

  // Erreurs SQL Server courantes
  switch (err.number) {
    case 2627:
    case 2601: status = 409; message = 'Cette valeur existe déjà (doublon).'; break;
    case 547:  status = 400; message = err.message.includes('REFERENCE')
                 ? 'Opération impossible : cet élément est utilisé ailleurs.'
                 : 'Contrainte non respectée (ex : date de fin avant la date de début).'; break;
    case 208:
    case 207:  status = 500; message = `Base pas à jour (${err.message}). Exécutez les scripts du dossier database dans l'ordre.`; break;
    default: break;
  }
  if (err.code === 'ESOCKET' || err.code === 'ELOGIN' || err.code === 'ETIMEOUT') {
    status = 503; message = 'Base de données indisponible.';
  }

  if (status >= 500) console.error(err);
  res.status(status).json({ message, ...(err.details && { details: err.details }) });
}

module.exports = { notFound, errorHandler };
