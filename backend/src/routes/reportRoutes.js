const router = require('express').Router();
const h = require('../middlewares/asyncHandler');
const ctrl = require('../controllers/reportController');

router.get('/activite', h(ctrl.activite));
router.get('/activite.xlsx', h(ctrl.activiteXlsx));

module.exports = router;
