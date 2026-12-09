const router = require('express').Router();
const h = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { competence, etat } = require('../validators/schemas');
const ctrl = require('../controllers/competenceController');

router.route('/')
  .get(h(ctrl.list))
  .post(validate(competence), h(ctrl.create));

router.get('/summary', h(ctrl.summary));   // avant /:id

router.route('/:id')
  .get(h(ctrl.get))
  .put(validate(competence), h(ctrl.update))
  .delete(h(ctrl.remove));

router.patch('/:id/etat', validate(etat), h(ctrl.updateEtat));

module.exports = router;
