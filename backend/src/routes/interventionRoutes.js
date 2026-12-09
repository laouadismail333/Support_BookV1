const router = require('express').Router();
const h = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { intervention, statut, solution } = require('../validators/schemas');
const ctrl = require('../controllers/interventionController');

router.route('/')
  .get(h(ctrl.list))
  .post(validate(intervention), h(ctrl.create));

router.route('/:id')
  .get(h(ctrl.get))
  .put(validate(intervention), h(ctrl.update))
  .delete(h(ctrl.remove));

router.patch('/:id/statut', validate(statut), h(ctrl.updateStatut));

router.route('/:id/solutions')
  .get(h(ctrl.listSolutions))
  .post(validate(solution), h(ctrl.addSolution));

module.exports = router;
