"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_js_1 = require("../controllers/authController.js");
const locationController_js_1 = require("../controllers/locationController.js");
const resourceController_js_1 = require("../controllers/resourceController.js");
const personnelController_js_1 = require("../controllers/personnelController.js");
const requestController_js_1 = require("../controllers/requestController.js");
const allocationController_js_1 = require("../controllers/allocationController.js");
const dashboardController_js_1 = require("../controllers/dashboardController.js");
const auth_js_1 = require("../middleware/auth.js");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
// ==========================================
// 1. PUBLIC & AUTHENTICATION ENDPOINTS
// ==========================================
router.post('/auth/register', authController_js_1.register);
router.post('/auth/login', authController_js_1.login);
router.get('/auth/me', auth_js_1.authenticateJWT, authController_js_1.getMe);
// ==========================================
// 2. DASHBOARD & NOTIFICATIONS
// ==========================================
router.get('/dashboard/stats', auth_js_1.authenticateJWT, dashboardController_js_1.getDashboardStats);
router.get('/dashboard/notifications', auth_js_1.authenticateJWT, dashboardController_js_1.getNotifications);
router.post('/dashboard/notifications/read', auth_js_1.authenticateJWT, dashboardController_js_1.markNotificationsAsRead);
// ==========================================
// 3. LOCATIONS MODULE (Role-based restriction)
// ==========================================
router.get('/locations', auth_js_1.authenticateJWT, locationController_js_1.getLocations);
router.get('/locations/:id', auth_js_1.authenticateJWT, locationController_js_1.getLocationById);
router.post('/locations', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN, client_1.Role.COORDINATOR), locationController_js_1.createLocation);
router.put('/locations/:id', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN, client_1.Role.COORDINATOR, client_1.Role.FIELD_OFFICER), locationController_js_1.updateLocation);
router.delete('/locations/:id', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN), locationController_js_1.deleteLocation);
// ==========================================
// 4. RESOURCES MODULE (Inventory Tracking)
// ==========================================
router.get('/resources', auth_js_1.authenticateJWT, resourceController_js_1.getResources);
router.get('/resources/:id', auth_js_1.authenticateJWT, resourceController_js_1.getResourceById);
router.post('/resources', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN, client_1.Role.COORDINATOR), resourceController_js_1.createResource);
router.put('/resources/:id', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN, client_1.Role.COORDINATOR), resourceController_js_1.updateResource);
router.delete('/resources/:id', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN), resourceController_js_1.deleteResource);
// ==========================================
// 5. PERSONNEL MODULE (Rescue Team Profiles)
// ==========================================
router.get('/personnel', auth_js_1.authenticateJWT, personnelController_js_1.getPersonnel);
router.get('/personnel/:id', auth_js_1.authenticateJWT, personnelController_js_1.getPersonnelById);
router.post('/personnel', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN, client_1.Role.COORDINATOR), personnelController_js_1.createPersonnel);
router.put('/personnel/:id', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN, client_1.Role.COORDINATOR, client_1.Role.FIELD_OFFICER), personnelController_js_1.updatePersonnel);
router.delete('/personnel/:id', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN), personnelController_js_1.deletePersonnel);
// ==========================================
// 6. EMERGENCY REQUESTS MODULE
// ==========================================
router.get('/requests', auth_js_1.authenticateJWT, requestController_js_1.getRequests);
router.get('/requests/:id', auth_js_1.authenticateJWT, requestController_js_1.getRequestById);
router.post('/requests', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN, client_1.Role.COORDINATOR, client_1.Role.FIELD_OFFICER, client_1.Role.VOLUNTEER), requestController_js_1.createRequest);
router.put('/requests/:id', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN, client_1.Role.COORDINATOR, client_1.Role.FIELD_OFFICER), requestController_js_1.updateRequest);
router.delete('/requests/:id', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN), requestController_js_1.deleteRequest);
// ==========================================
// 7. ALLOCATION & DISPATCH MODULE
// ==========================================
router.get('/allocations', auth_js_1.authenticateJWT, allocationController_js_1.getAllocations);
router.get('/allocations/suggestions', auth_js_1.authenticateJWT, allocationController_js_1.getAutoAllocationSuggestions);
router.post('/allocations', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN, client_1.Role.COORDINATOR), allocationController_js_1.createAllocation);
router.post('/allocations/:id/dispatch', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN, client_1.Role.COORDINATOR, client_1.Role.FIELD_OFFICER), allocationController_js_1.dispatchAllocation);
router.post('/allocations/:id/deliver', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN, client_1.Role.COORDINATOR, client_1.Role.FIELD_OFFICER), allocationController_js_1.deliverAllocation);
router.delete('/allocations/:id', auth_js_1.authenticateJWT, (0, auth_js_1.authorizeRoles)(client_1.Role.ADMIN, client_1.Role.COORDINATOR), allocationController_js_1.deleteAllocation);
exports.default = router;
