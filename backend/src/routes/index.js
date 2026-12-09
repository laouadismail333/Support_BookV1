const router = require('express').Router();
const { requireAuth } = require('../middlewares/auth');

// ----- Public -----
router.get('/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
router.use('/auth', require('./authRoutes'));   // /login public, /me et /password protégés

// ----- Tout le reste exige une connexion -----
router.use(requireAuth);

router.use('/users',          require('./userRoutes'));      // admin uniquement
router.use('/clients',        require('./clientRoutes'));
router.use('/interventions',  require('./interventionRoutes'));
router.use('/solutions',      require('./solutionRoutes'));
router.use('/competences',    require('./competenceRoutes'));
router.use('/seances',        require('./seanceRoutes'));
router.use('/plan-formation', require('./planFormationRoutes'));
router.use('/planning',       require('./planningRoutes'));
router.use('/timer',          require('./timerRoutes'));
router.use('/reports',        require('./reportRoutes'));
router.use('/stats',          require('./statsRoutes'));

module.exports = router;
