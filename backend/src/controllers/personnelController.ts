import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/db.js';

const personnelSchema = z.object({
  name: z.string().min(2),
  skills: z.string().min(3),
  availability: z.boolean().default(true),
  assignedRegionId: z.string().uuid(),
  contactDetails: z.string().min(5),
  userId: z.string().uuid().optional().nullable(),
});

export const getPersonnel = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const personnel = await prisma.personnel.findMany({
      orderBy: { name: 'asc' },
      include: {
        assignedRegion: {
          select: {
            id: true,
            regionName: true,
          },
        },
        user: {
          select: {
            id: true,
            email: true,
            role: true,
          },
        },
      },
    });
    res.json(personnel);
  } catch (error) {
    next(error);
  }
};

export const getPersonnelById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const person = await prisma.personnel.findUnique({
      where: { id },
      include: {
        assignedRegion: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            role: true,
          },
        },
        allocations: {
          include: {
            request: true,
          },
        },
      },
    });

    if (!person) {
      return res.status(404).json({ error: 'Personnel record not found.' });
    }

    res.json(person);
  } catch (error) {
    next(error);
  }
};

export const createPersonnel = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const validatedData = personnelSchema.parse(req.body);

    const person = await prisma.personnel.create({
      data: {
        name: validatedData.name,
        skills: validatedData.skills,
        availability: validatedData.availability,
        assignedRegionId: validatedData.assignedRegionId,
        contactDetails: validatedData.contactDetails,
        userId: validatedData.userId || null,
      },
    });

    res.status(201).json(person);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    next(error);
  }
};

export const updatePersonnel = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const validatedData = personnelSchema.parse(req.body);

    const person = await prisma.personnel.update({
      where: { id },
      data: {
        name: validatedData.name,
        skills: validatedData.skills,
        availability: validatedData.availability,
        assignedRegionId: validatedData.assignedRegionId,
        contactDetails: validatedData.contactDetails,
        userId: validatedData.userId || null,
      },
    });

    res.json(person);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: error.errors });
    }
    next(error);
  }
};

export const deletePersonnel = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const person = await prisma.personnel.findUnique({ where: { id } });

    if (!person) {
      return res.status(404).json({ error: 'Personnel record not found.' });
    }

    await prisma.personnel.delete({ where: { id } });
    res.json({ message: 'Personnel deleted successfully.' });
  } catch (error) {
    next(error);
  }
};
