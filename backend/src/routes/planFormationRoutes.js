const router = require('express').Router();
const h = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { planFormation } = require('../validators/schemas');
const ctrl = require('../controllers/planFormationController');

router.route('/')
  .get(h(ctrl.get))
  .put(validate(planFormation), h(ctrl.upsert));

module.exports = router;
