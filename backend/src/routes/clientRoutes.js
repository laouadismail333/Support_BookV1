const router = require('express').Router();
const h = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { requireAdmin } = require('../middlewares/auth');
const { client, fiche, contact } = require('../validators/schemas');
const ctrl = require('../controllers/clientController');

router.route('/')
  .get(h(ctrl.list))
  .post(validate(client), h(ctrl.create));

router.route('/:id')
  .get(h(ctrl.get))
  .put(validate(client), h(ctrl.update))
  .delete(requireAdmin, h(ctrl.remove));

// Fiche technique + contacts
router.route('/:id/fiche')
  .get(h(ctrl.getFiche))
  .put(validate(fiche), h(ctrl.saveFiche));

router.post('/:id/contacts', validate(contact), h(ctrl.addContact));
router.route('/:id/contacts/:contactId')
  .put(validate(contact), h(ctrl.updateContact))
  .delete(h(ctrl.removeContact));

module.exports = router;
