import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';

const locationSchema = z.object({
  regionName: z.string().min(2),
  gpsCoordinates: z.string().min(3),
  populationAffected: z.number().int().nonnegative().default(0),
  riskLevel: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  status: z.enum(['SAFE', 'WARNING', 'ACTIVE_DISASTER']),
});

export const getLocations = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const locations = await prisma.location.findMany({
      orderBy: { regionName: 'asc' },
      include: {
        _count: {
          select: {
            resources: true,
            personnel: true,
            requests: true,
          },
        },
      },
    });
    res.json(locations);
  } catch (error) {
    next(error);
  }
};

export const getLocationById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const location = await prisma.location.findUnique({
      where: { id },
      include: {
        resources: true,
        personnel: true,
        requests: {
          include: {
            allocations: {
              include: {
                resource: true,
              },
            },
          },
        },
      },
    });

    if (!location) {
      return res.status(404).json({ error: 'Location not found.' });
    }

    res.json(location);
  } catch (error) {
    next(error);
  }
};

export const createLocation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validatedData = locationSchema.parse(req.body);

    const existing = await prisma.location.findFirst({
      where: { regionName: validatedData.regionName },
    });

    if (existing) {
      return res.status(400).json({ error: 'Location with this region name already exists.' });
    }

    const location = await prisma.location.create({
      data: validatedData,
    });

    // Create system notification
    await prisma.notification.create({
      data: {
        title: `New Region Tracked: ${location.regionName}`,
        message: `A new disaster tracking zone has been registered. Risk level: ${location.riskLevel}. Status: ${location.status}.`,
        type: 'INFO',
      },
    });

    res.status(201).json(location);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    next(error);
  }
};

export const updateLocation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const validatedData = locationSchema.parse(req.body);

    const location = await prisma.location.update({
      where: { id },
      data: validatedData,
    });

    // If active disaster or critical risk, generate alert notification
    if (location.status === 'ACTIVE_DISASTER' || location.riskLevel === 'CRITICAL') {
      await prisma.notification.create({
        data: {
          title: `CRISIS ALERT: ${location.regionName}`,
          message: `Region status elevated to ${location.status} with ${location.riskLevel} risk level. Affected population: ${location.populationAffected}.`,
          type: 'ALERT',
        },
      });
    }

    res.json(location);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    next(error);
  }
};

export const deleteLocation = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const location = await prisma.location.findUnique({ where: { id } });

    if (!location) {
      return res.status(404).json({ error: 'Location not found.' });
    }

    await prisma.location.delete({ where: { id } });

    res.json({ message: 'Location deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
