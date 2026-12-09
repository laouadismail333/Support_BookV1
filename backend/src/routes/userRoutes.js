const router = require('express').Router();
const h = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { requireAdmin } = require('../middlewares/auth');
const { userCreate, userUpdate, userPassword } = require('../validators/schemas');
const ctrl = require('../controllers/userController');

router.use(requireAdmin);

router.route('/')
  .get(h(ctrl.list))
  .post(validate(userCreate), h(ctrl.create));

router.put('/:id', validate(userUpdate), h(ctrl.update));
router.put('/:id/password', validate(userPassword), h(ctrl.resetPassword));

module.exports = router;
