const router = require('express').Router();
const h = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { solution } = require('../validators/schemas');
const ctrl = require('../controllers/solutionController');

// Création : POST /api/interventions/:id/solutions
router.get('/', h(ctrl.list));

router.route('/:id')
  .get(h(ctrl.get))
  .put(validate(solution), h(ctrl.update))
  .delete(h(ctrl.remove));

module.exports = router;
