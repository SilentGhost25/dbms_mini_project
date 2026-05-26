import { Router } from 'express';
import { login, register, getMe } from '../controllers/authController.js';
import { getLocations, getLocationById, createLocation, updateLocation, deleteLocation } from '../controllers/locationController.js';
import { getResources, getResourceById, createResource, updateResource, deleteResource } from '../controllers/resourceController.js';
import { getPersonnel, getPersonnelById, createPersonnel, updatePersonnel, deletePersonnel } from '../controllers/personnelController.js';
import { getRequests, getRequestById, createRequest, updateRequest, deleteRequest } from '../controllers/requestController.js';
import { getAllocations, createAllocation, dispatchAllocation, deliverAllocation, getAutoAllocationSuggestions, deleteAllocation } from '../controllers/allocationController.js';
import { getDashboardStats, getNotifications, markNotificationsAsRead } from '../controllers/dashboardController.js';
import { authenticateJWT, authorizeRoles } from '../middleware/auth.js';
import { Role } from '@prisma/client';

const router = Router();

// ==========================================
// 1. PUBLIC & AUTHENTICATION ENDPOINTS
// ==========================================
router.post('/auth/register', register);
router.post('/auth/login', login);
router.get('/auth/me', authenticateJWT, getMe);

// ==========================================
// 2. DASHBOARD & NOTIFICATIONS
// ==========================================
router.get('/dashboard/stats', authenticateJWT, getDashboardStats);
router.get('/dashboard/notifications', authenticateJWT, getNotifications);
router.post('/dashboard/notifications/read', authenticateJWT, markNotificationsAsRead);

// ==========================================
// 3. LOCATIONS MODULE (Role-based restriction)
// ==========================================
router.get('/locations', authenticateJWT, getLocations);
router.get('/locations/:id', authenticateJWT, getLocationById);
router.post('/locations', authenticateJWT, authorizeRoles(Role.ADMIN, Role.COORDINATOR), createLocation);
router.put('/locations/:id', authenticateJWT, authorizeRoles(Role.ADMIN, Role.COORDINATOR, Role.FIELD_OFFICER), updateLocation);
router.delete('/locations/:id', authenticateJWT, authorizeRoles(Role.ADMIN), deleteLocation);

// ==========================================
// 4. RESOURCES MODULE (Inventory Tracking)
// ==========================================
router.get('/resources', authenticateJWT, getResources);
router.get('/resources/:id', authenticateJWT, getResourceById);
router.post('/resources', authenticateJWT, authorizeRoles(Role.ADMIN, Role.COORDINATOR), createResource);
router.put('/resources/:id', authenticateJWT, authorizeRoles(Role.ADMIN, Role.COORDINATOR), updateResource);
router.delete('/resources/:id', authenticateJWT, authorizeRoles(Role.ADMIN), deleteResource);

// ==========================================
// 5. PERSONNEL MODULE (Rescue Team Profiles)
// ==========================================
router.get('/personnel', authenticateJWT, getPersonnel);
router.get('/personnel/:id', authenticateJWT, getPersonnelById);
router.post('/personnel', authenticateJWT, authorizeRoles(Role.ADMIN, Role.COORDINATOR), createPersonnel);
router.put('/personnel/:id', authenticateJWT, authorizeRoles(Role.ADMIN, Role.COORDINATOR, Role.FIELD_OFFICER), updatePersonnel);
router.delete('/personnel/:id', authenticateJWT, authorizeRoles(Role.ADMIN), deletePersonnel);

// ==========================================
// 6. EMERGENCY REQUESTS MODULE
// ==========================================
router.get('/requests', authenticateJWT, getRequests);
router.get('/requests/:id', authenticateJWT, getRequestById);
router.post('/requests', authenticateJWT, authorizeRoles(Role.ADMIN, Role.COORDINATOR, Role.FIELD_OFFICER, Role.VOLUNTEER), createRequest);
router.put('/requests/:id', authenticateJWT, authorizeRoles(Role.ADMIN, Role.COORDINATOR, Role.FIELD_OFFICER), updateRequest);
router.delete('/requests/:id', authenticateJWT, authorizeRoles(Role.ADMIN), deleteRequest);

// ==========================================
// 7. ALLOCATION & DISPATCH MODULE
// ==========================================
router.get('/allocations', authenticateJWT, getAllocations);
router.get('/allocations/suggestions', authenticateJWT, getAutoAllocationSuggestions);
router.post('/allocations', authenticateJWT, authorizeRoles(Role.ADMIN, Role.COORDINATOR), createAllocation);
router.post('/allocations/:id/dispatch', authenticateJWT, authorizeRoles(Role.ADMIN, Role.COORDINATOR, Role.FIELD_OFFICER), dispatchAllocation);
router.post('/allocations/:id/deliver', authenticateJWT, authorizeRoles(Role.ADMIN, Role.COORDINATOR, Role.FIELD_OFFICER), deliverAllocation);
router.delete('/allocations/:id', authenticateJWT, authorizeRoles(Role.ADMIN, Role.COORDINATOR), deleteAllocation);

export default router;
