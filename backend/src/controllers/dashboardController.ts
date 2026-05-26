import { Request, Response, NextFunction } from 'express';
import prisma from '../config/db.js';

export const getDashboardStats = async (req: Request, res: Response, next: NextFunction) => {
  try {
    // 1. Core KPIs
    const totalLocations = await prisma.location.count();
    const activeDisasterLocations = await prisma.location.count({
      where: { status: 'ACTIVE_DISASTER' },
    });

    const activeRequests = await prisma.request.count({
      where: {
        status: { in: ['PENDING', 'APPROVED', 'IN_PROGRESS'] },
      },
    });

    const pendingRequests = await prisma.request.count({
      where: { status: 'PENDING' },
    });

    const totalAllocations = await prisma.allocation.count();
    const activeDispatches = await prisma.allocation.count({
      where: { dispatchStatus: 'DISPATCHED' },
    });

    // 2. Personnel Availability stats
    const totalPersonnel = await prisma.personnel.count();
    const availablePersonnel = await prisma.personnel.count({
      where: { availability: true },
    });
    const deployedPersonnel = totalPersonnel - availablePersonnel;

    // 3. Resource Inventory Quantities (using SUM & GROUP BY - Aggregate requirements)
    const resourcesByType = await prisma.resource.groupBy({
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
    const lowStockResources = await prisma.resource.findMany({
      where: { status: 'LOW_STOCK' },
      include: {
        location: {
          select: { regionName: true },
        },
      },
    });

    // 5. Recent notifications
    const notifications = await prisma.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: 8,
    });

    // 6. Recent system activity (consolidated log)
    const recentLogs = await prisma.inventoryLog.findMany({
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
  } catch (error) {
    next(error);
  }
};

export const getNotifications = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const notifications = await prisma.notification.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json(notifications);
  } catch (error) {
    next(error);
  }
};

export const markNotificationsAsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.notification.updateMany({
      data: { isRead: true },
    });
    res.json({ message: 'Notifications marked as read.' });
  } catch (error) {
    next(error);
  }
};
