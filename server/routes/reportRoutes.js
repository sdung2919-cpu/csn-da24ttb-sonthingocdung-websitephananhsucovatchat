const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const upload = require('../middleware/uploadMiddleware');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', verifyToken, authorizeRoles('admin'), reportController.getAllReports);
router.post('/', verifyToken, authorizeRoles('student', 'lecturer'), upload.array('images', 5), reportController.createReport);
router.get('/:id', verifyToken, reportController.getReportById);

module.exports = router;