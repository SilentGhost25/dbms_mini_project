import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';
import { ResourceStatus, ResourceType } from '@prisma/client';

const resourceSchema = z.object({
  type: z.enum(['FOOD', 'WATER', 'MEDICAL', 'SHELTER', 'CLOTHING', 'PERSONNEL', 'VEHICLE', 'TOOLS']),
  quantity: z.number().nonnegative(),
  unit: z.string().min(1),
  locationId: z.string().uuid(),
  status: z.enum(['AVAILABLE', 'ALLOCATED', 'EXPIRED', 'LOW_STOCK']).default('AVAILABLE'),
  expiryDate: z.string().optional().nullable(),
});

export const getResources = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const resources = await prisma.resource.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        location: {
          select: {
            id: true,
            regionName: true,
          },
        },
      },
    });
    res.json(resources);
  } catch (error) {
    next(error);
  }
};

export const getResourceById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const resource = await prisma.resource.findUnique({
      where: { id },
      include: {
        location: true,
        allocations: {
          include: {
            request: true,
          },
        },
      },
    });

    if (!resource) {
      return res.status(404).json({ error: 'Resource not found.' });
    }

    res.json(resource);
  } catch (error) {
    next(error);
  }
};

export const createResource = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validatedData = resourceSchema.parse(req.body);

    const resource = await prisma.resource.create({
      data: {
        type: validatedData.type,
        quantity: validatedData.quantity,
        unit: validatedData.unit,
        locationId: validatedData.locationId,
        status: validatedData.quantity < 20 ? ResourceStatus.LOW_STOCK : validatedData.status,
        expiryDate: validatedData.expiryDate ? new Date(validatedData.expiryDate) : null,
      },
    });

    // Write to audit logs
    await prisma.inventoryLog.create({
      data: {
        resourceId: resource.id,
        actionType: 'ADD',
        quantityChanged: resource.quantity,
        performedById: req.user?.id as string,
      },
    });

    // Generate notification if low stock
    if (resource.quantity < 20) {
      const locationName = await prisma.location.findUnique({
        where: { id: resource.locationId },
        select: { regionName: true },
      });
      await prisma.notification.create({
        data: {
          title: `Low Stock Level Warning`,
          message: `Newly added resource ${resource.type} at ${locationName?.regionName || 'Warehouse'} is low in stock: only ${resource.quantity} ${resource.unit} registered.`,
          type: 'WARNING',
        },
      });
    }

    res.status(201).json(resource);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    next(error);
  }
};

export const updateResource = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const validatedData = resourceSchema.parse(req.body);

    const oldResource = await prisma.resource.findUnique({ where: { id } });
    if (!oldResource) {
      return res.status(404).json({ error: 'Resource not found.' });
    }

    const qtyDiff = validatedData.quantity - oldResource.quantity;

    const resource = await prisma.resource.update({
      where: { id },
      data: {
        type: validatedData.type,
        quantity: validatedData.quantity,
        unit: validatedData.unit,
        locationId: validatedData.locationId,
        status: validatedData.quantity < 20 ? ResourceStatus.LOW_STOCK : validatedData.status,
        expiryDate: validatedData.expiryDate ? new Date(validatedData.expiryDate) : null,
      },
    });

    // If quantity changed, log in audit history
    if (qtyDiff !== 0) {
      await prisma.inventoryLog.create({
        data: {
          resourceId: resource.id,
          actionType: qtyDiff > 0 ? 'ADD' : 'CONSUME',
          quantityChanged: qtyDiff,
          performedById: req.user?.id as string,
        },
      });
    }

    // Trigger warning notifications if quantity slips below threshold
    if (resource.quantity < 20 && oldResource.quantity >= 20) {
      const locationName = await prisma.location.findUnique({
        where: { id: resource.locationId },
        select: { regionName: true },
      });
      await prisma.notification.create({
        data: {
          title: `Resource Depleted Alert: ${resource.type}`,
          message: `Resource at region ${locationName?.regionName || 'Warehouse'} slipped under safety threshold. Status: LOW_STOCK. Available: ${resource.quantity} ${resource.unit}.`,
          type: 'WARNING',
        },
      });
    }

    res.json(resource);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    next(error);
  }
};

export const deleteResource = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const resource = await prisma.resource.findUnique({ where: { id } });

    if (!resource) {
      return res.status(404).json({ error: 'Resource not found.' });
    }

    await prisma.resource.delete({ where: { id } });
    res.json({ message: 'Resource deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
