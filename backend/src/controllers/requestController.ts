import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';
import { PriorityLevel, RequestStatus } from '@prisma/client';

const requestSchema = z.object({
  disasterType: z.string().min(2),
  affectedAreaId: z.string().uuid(),
  priorityLevel: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
  requiredResources: z.array(
    z.object({
      type: z.enum(['FOOD', 'WATER', 'MEDICAL', 'SHELTER', 'CLOTHING', 'PERSONNEL', 'VEHICLE', 'TOOLS']),
      quantity: z.number().positive(),
    })
  ),
  status: z.enum(['PENDING', 'APPROVED', 'IN_PROGRESS', 'FULFILLED', 'CANCELLED']).default('PENDING'),
});

export const getRequests = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requests = await prisma.request.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        affectedArea: {
          select: {
            id: true,
            regionName: true,
            status: true,
            riskLevel: true,
          },
        },
        allocations: {
          include: {
            resource: true,
            assignedPersonnel: true,
          },
        },
      },
    });
    res.json(requests);
  } catch (error) {
    next(error);
  }
};

export const getRequestById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const request = await prisma.request.findUnique({
      where: { id },
      include: {
        affectedArea: true,
        allocations: {
          include: {
            resource: true,
            assignedPersonnel: true,
          },
        },
      },
    });

    if (!request) {
      return res.status(404).json({ error: 'Emergency request not found.' });
    }

    res.json(request);
  } catch (error) {
    next(error);
  }
};

export const createRequest = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validatedData = requestSchema.parse(req.body);

    const request = await prisma.request.create({
      data: {
        disasterType: validatedData.disasterType,
        affectedAreaId: validatedData.affectedAreaId,
        priorityLevel: validatedData.priorityLevel,
        requiredResources: validatedData.requiredResources as any, // Cast for Prisma Json field
        status: validatedData.status,
      },
    });

    const locationName = await prisma.location.findUnique({
      where: { id: request.affectedAreaId },
      select: { regionName: true },
    });

    // Alert system regarding new request
    await prisma.notification.create({
      data: {
        title: `EMERGENCY REQUEST: ${request.priorityLevel}`,
        message: `New disaster relief request created for ${locationName?.regionName || 'Affected Zone'}. Disaster Type: ${request.disasterType}.`,
        type: request.priorityLevel === 'CRITICAL' ? 'ALERT' : 'INFO',
      },
    });

    res.status(201).json(request);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    next(error);
  }
};

export const updateRequest = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const validatedData = requestSchema.parse(req.body);

    const oldRequest = await prisma.request.findUnique({ where: { id } });
    if (!oldRequest) {
      return res.status(404).json({ error: 'Request not found.' });
    }

    const request = await prisma.request.update({
      where: { id },
      data: {
        disasterType: validatedData.disasterType,
        affectedAreaId: validatedData.affectedAreaId,
        priorityLevel: validatedData.priorityLevel,
        requiredResources: validatedData.requiredResources as any,
        status: validatedData.status,
      },
    });

    // Notify users if status changed
    if (oldRequest.status !== request.status) {
      await prisma.notification.create({
        data: {
          title: `Request Status Updated`,
          message: `Relief Request for ${request.disasterType} changed status from ${oldRequest.status} to ${request.status}.`,
          type: 'INFO',
        },
      });
    }

    res.json(request);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    next(error);
  }
};

export const deleteRequest = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const request = await prisma.request.findUnique({ where: { id } });

    if (!request) {
      return res.status(404).json({ error: 'Request not found.' });
    }

    await prisma.request.delete({ where: { id } });
    res.json({ message: 'Request deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
