const express = require('express');
const t = require('../controllers/technicianController');
const { updateStatus } = require('../controllers/complaintController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const v = require('../validators/complaintValidator');
const { ROLES } = require('../utils/constants');

const router = express.Router();
router.use(protect, authorize(ROLES.TECHNICIAN));

router.get('/dashboard', t.dashboard);
router.get('/tasks', v.listRules, validate, t.tasks);
router.patch('/tasks/:id/accept', v.idParam, validate, t.accept);
router.patch('/tasks/:id/reject', v.rejectRules, validate, t.reject);
router.patch('/tasks/:id/status', v.statusRules, validate, updateStatus);

module.exports = router;
