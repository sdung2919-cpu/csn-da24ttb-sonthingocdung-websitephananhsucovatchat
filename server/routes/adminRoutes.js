const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

router.use(verifyToken, authorizeRoles('admin'));
router.get('/stats', adminController.getStats);
router.get('/reports', adminController.getReports);
router.post('/reports/bulk-approve', adminController.bulkApproveReports);
router.post('/reports/bulk-delete', adminController.bulkDeleteReports);
router.patch('/reports/:id', adminController.updateReport);
router.delete('/reports/:id', adminController.deleteReport);
router.post('/assign', adminController.assignTechnician);
router.get('/categories', adminController.getCategories);
router.get('/technicians', adminController.getTechnicians);

module.exports = router;