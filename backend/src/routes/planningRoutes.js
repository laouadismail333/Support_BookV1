const router = require('express').Router();
const h = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { planning, planningMove, planningStatut } = require('../validators/schemas');
const ctrl = require('../controllers/planningController');

router.route('/')
  .get(h(ctrl.list))
  .post(validate(planning), h(ctrl.create));

router.route('/:id')
  .get(h(ctrl.get))
  .put(validate(planning), h(ctrl.update))
  .delete(h(ctrl.remove));

router.patch('/:id/move', validate(planningMove), h(ctrl.move));
router.patch('/:id/statut', validate(planningStatut), h(ctrl.updateStatut));
router.post('/:id/intervention', h(ctrl.toIntervention));

module.exports = router;
