const router = require('express').Router();
const h = require('../middlewares/asyncHandler');
const validate = require('../middlewares/validate');
const { timerStart } = require('../validators/schemas');
const ctrl = require('../controllers/timerController');

router.get('/', h(ctrl.current));
router.post('/start', validate(timerStart), h(ctrl.start));
router.post('/stop', h(ctrl.stop));
router.post('/cancel', h(ctrl.cancel));

module.exports = router;
