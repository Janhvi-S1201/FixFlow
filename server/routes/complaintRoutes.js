const express = require('express');
const c = require('../controllers/complaintController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadImage } = require('../middleware/uploadMiddleware');
const validate = require('../middleware/validateMiddleware');
const v = require('../validators/complaintValidator');
const { ROLES } = require('../utils/constants');

const { RESIDENT, ADMIN, TECHNICIAN } = ROLES;
const router = express.Router();
router.use(protect);

router.post('/', authorize(RESIDENT), uploadImage, v.createRules, validate, c.create);
router.get('/', v.listRules, validate, c.list);
router.get('/:id', v.idParam, validate, c.getOne);
router.put('/:id', authorize(RESIDENT), v.updateRules, validate, c.update);
router.delete('/:id', authorize(RESIDENT, ADMIN), v.idParam, validate, c.remove);
router.patch('/:id/assign', authorize(ADMIN), v.assignRules, validate, c.assign);
router.patch('/:id/status', authorize(ADMIN, TECHNICIAN), v.statusRules, validate, c.updateStatus);
router.patch('/:id/reopen', authorize(RESIDENT), v.reopenRules, validate, c.reopen);
router.get('/:id/activity', v.idParam, validate, c.activity);
router.post('/:id/feedback', authorize(RESIDENT), v.feedbackRules, validate, c.feedback);

module.exports = router;
