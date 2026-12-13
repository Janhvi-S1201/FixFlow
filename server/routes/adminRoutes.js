const express = require('express');
const a = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const { registerRules } = require('../validators/authValidator');
const { technicianStatusRules, userListRules } = require('../validators/adminValidator');
const { priorityRules } = require('../validators/complaintValidator');
const { ROLES } = require('../utils/constants');

const router = express.Router();
router.use(protect, authorize(ROLES.ADMIN));

router.get('/dashboard', a.dashboard);
router.get('/analytics', a.analytics);
router.get('/technicians', a.technicians);
router.post('/technicians', registerRules, validate, a.createTechnician);
router.patch('/technicians/:id', technicianStatusRules, validate, a.setTechnicianStatus);
router.get('/residents', userListRules, validate, a.residents);
router.patch('/complaints/:id/priority', priorityRules, validate, a.setPriority);

module.exports = router;
