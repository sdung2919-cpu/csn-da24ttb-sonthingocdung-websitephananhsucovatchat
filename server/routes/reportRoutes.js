const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const upload = require('../middleware/uploadMiddleware');
const { optionalAuth } = require('../middleware/authMiddleware');

router.get('/', optionalAuth, reportController.getAllReports);
router.get('/categories', reportController.getCategories);
router.get('/locations', reportController.getLocations);
router.post('/', optionalAuth, upload.array('images', 5), reportController.createReport);
router.get('/:id', reportController.getReportById);

module.exports = router;