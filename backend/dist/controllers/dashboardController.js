"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.markNotificationsAsRead = exports.getNotifications = exports.getDashboardStats = void 0;
const db_js_1 = __importDefault(require("../config/db.js"));
const getDashboardStats = async (req, res, next) => {
    try {
        // 1. Core KPIs
        const totalLocations = await db_js_1.default.location.count();
        const activeDisasterLocations = await db_js_1.default.location.count({
            where: { status: 'ACTIVE_DISASTER' },
        });
        const activeRequests = await db_js_1.default.request.count({
            where: {
                status: { in: ['PENDING', 'APPROVED', 'IN_PROGRESS'] },
            },
        });
        const pendingRequests = await db_js_1.default.request.count({
            where: { status: 'PENDING' },
        });
        const totalAllocations = await db_js_1.default.allocation.count();
        const activeDispatches = await db_js_1.default.allocation.count({
            where: { dispatchStatus: 'DISPATCHED' },
        });
        // 2. Personnel Availability stats
        const totalPersonnel = await db_js_1.default.personnel.count();
        const availablePersonnel = await db_js_1.default.personnel.count({
            where: { availability: true },
        });
        const deployedPersonnel = totalPersonnel - availablePersonnel;
        // 3. Resource Inventory Quantities (using SUM & GROUP BY - Aggregate requirements)
        const resourcesByType = await db_js_1.default.resource.groupBy({
            by: ['type'],
            _sum: {
                quantity: true,
            },
            _count: {
                id: true,
            },
        });
        // Map resources to consistent layout
        const inventoryStats = resourcesByType.map((r) => ({
            type: r.type,
            totalQuantity: r._sum.quantity || 0,
            recordsCount: r._count.id,
        }));
        // 4. Low stock resource count
        const lowStockResources = await db_js_1.default.resource.findMany({
            where: { status: 'LOW_STOCK' },
            include: {
                location: {
                    select: { regionName: true },
                },
            },
        });
        // 5. Recent notifications
        const notifications = await db_js_1.default.notification.findMany({
            orderBy: { createdAt: 'desc' },
            take: 8,
        });
        // 6. Recent system activity (consolidated log)
        const recentLogs = await db_js_1.default.inventoryLog.findMany({
            orderBy: { loggedAt: 'desc' },
            take: 6,
            include: {
                resource: {
                    select: { type: true, unit: true },
                },
                performedBy: {
                    select: { name: true, role: true },
                },
            },
        });
        res.json({
            summary: {
                totalLocations,
                activeDisasterLocations,
                activeRequests,
                pendingRequests,
                totalAllocations,
                activeDispatches,
                totalPersonnel,
                availablePersonnel,
                deployedPersonnel,
            },
            inventoryStats,
            lowStockResources,
            notifications,
            recentActivities: recentLogs.map((log) => ({
                id: log.id,
                timestamp: log.loggedAt,
                user: log.performedBy.name,
                role: log.performedBy.role,
                action: log.actionType,
                details: `${log.actionType} of ${Math.abs(log.quantityChanged)} units of ${log.resource.type}`,
            })),
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getDashboardStats = getDashboardStats;
const getNotifications = async (req, res, next) => {
    try {
        const notifications = await db_js_1.default.notification.findMany({
            orderBy: { createdAt: 'desc' },
            take: 20,
        });
        res.json(notifications);
    }
    catch (error) {
        next(error);
    }
};
exports.getNotifications = getNotifications;
const markNotificationsAsRead = async (req, res, next) => {
    try {
        await db_js_1.default.notification.updateMany({
            data: { isRead: true },
        });
        res.json({ message: 'Notifications marked as read.' });
    }
    catch (error) {
        next(error);
    }
};
exports.markNotificationsAsRead = markNotificationsAsRead;
