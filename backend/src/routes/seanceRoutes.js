const router = require('express').Router();
const h = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { seance } = require('../validators/schemas');
const ctrl = require('../controllers/seanceController');

router.route('/')
  .get(h(ctrl.list))
  .post(validate(seance), h(ctrl.create));

router.route('/:id')
  .get(h(ctrl.get))
  .put(validate(seance), h(ctrl.update))
  .delete(h(ctrl.remove));

module.exports = router;
