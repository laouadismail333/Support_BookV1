const Timer = require('../models/timerModel');
const Intervention = require('../models/interventionModel');
const Planning = require('../models/planningModel');
const { AppError, orNotFound } = require('../utils/AppError');
const { assertOwnerOrAdmin } = require('../middlewares/auth');

// GET /api/timer → chronomètre en cours (ou null)
exports.current = async (req, res) => {
  res.json(await Timer.current(req.user.id));
};

// POST /api/timer/start { interventionId } ou { planningId }
// Si un chronomètre tourne déjà, il est arrêté (temps reporté) avant de démarrer le nouveau.
exports.start = async (req, res) => {
  const { interventionId, planningId } = req.body;
  if (!interventionId === !planningId) throw new AppError(400, 'Indiquez interventionId OU planningId');

  let libelle;
  if (interventionId) {
    const it = orNotFound(await Intervention.findById(interventionId), 'Intervention');
    assertOwnerOrAdmin(req, it.userId, 'intervention d\'un autre consultant');
    libelle = `${it.client} — ${it.objet}`;
  } else {
    const t = orNotFound(await Planning.findById(req.user.id, planningId), 'Tâche');
    libelle = t.client ? `${t.client} — ${t.titre}` : t.titre;
  }

  const stopped = await Timer.stop(req.user.id);
  const timer = await Timer.start(req.user.id, { interventionId, planningId, libelle });
  res.status(201).json({ timer, stopped });
};

// POST /api/timer/stop → arrête et reporte le temps
exports.stop = async (req, res) => {
  res.json(orNotFound(await Timer.stop(req.user.id), 'Chronomètre en cours'));
};

// POST /api/timer/cancel → arrête sans rien reporter
exports.cancel = async (req, res) => {
  orNotFound(await Timer.cancel(req.user.id), 'Chronomètre en cours');
  res.status(204).end();
};
