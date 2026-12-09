const router = require('express').Router();
const h = require('../middlewares/asyncHandler');
const ctrl = require('../controllers/statsController');

router.get('/', h(ctrl.dashboard));

module.exports = router;
