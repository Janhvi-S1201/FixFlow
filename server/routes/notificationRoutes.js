const express = require('express');
const n = require('../controllers/notificationController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { idParam, pageRules } = require('../validators/common');

const router = express.Router();
router.use(protect);

router.get('/', pageRules, validate, n.list);
router.patch('/read-all', n.markAllRead);
router.patch('/:id/read', idParam, validate, n.markRead);

module.exports = router;
