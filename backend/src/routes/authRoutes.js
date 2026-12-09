const router = require('express').Router();
const h = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { requireAuth, loginLimiter } = require('../middlewares/auth');
const { login, changePassword } = require('../validators/schemas');
const ctrl = require('../controllers/authController');

router.post('/login', loginLimiter, validate(login), h(ctrl.login));
router.get('/me', requireAuth, h(ctrl.me));
router.put('/password', requireAuth, validate(changePassword), h(ctrl.changePassword));

module.exports = router;
