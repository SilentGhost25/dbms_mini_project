"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deletePersonnel = exports.updatePersonnel = exports.createPersonnel = exports.getPersonnelById = exports.getPersonnel = void 0;
const zod_1 = require("zod");
const db_js_1 = __importDefault(require("../config/db.js"));
const personnelSchema = zod_1.z.object({
    name: zod_1.z.string().min(2),
    skills: zod_1.z.string().min(3),
    availability: zod_1.z.boolean().default(true),
    assignedRegionId: zod_1.z.string().uuid(),
    contactDetails: zod_1.z.string().min(5),
    userId: zod_1.z.string().uuid().optional().nullable(),
});
const getPersonnel = async (req, res, next) => {
    try {
        const personnel = await db_js_1.default.personnel.findMany({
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
    }
    catch (error) {
        next(error);
    }
};
exports.getPersonnel = getPersonnel;
const getPersonnelById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const person = await db_js_1.default.personnel.findUnique({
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
    }
    catch (error) {
        next(error);
    }
};
exports.getPersonnelById = getPersonnelById;
const createPersonnel = async (req, res, next) => {
    try {
        const validatedData = personnelSchema.parse(req.body);
        const person = await db_js_1.default.personnel.create({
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
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ error: error.errors });
        }
        next(error);
    }
};
exports.createPersonnel = createPersonnel;
const updatePersonnel = async (req, res, next) => {
    try {
        const { id } = req.params;
        const validatedData = personnelSchema.parse(req.body);
        const person = await db_js_1.default.personnel.update({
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
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ error: error.errors });
        }
        next(error);
    }
};
exports.updatePersonnel = updatePersonnel;
const deletePersonnel = async (req, res, next) => {
    try {
        const { id } = req.params;
        const person = await db_js_1.default.personnel.findUnique({ where: { id } });
        if (!person) {
            return res.status(404).json({ error: 'Personnel record not found.' });
        }
        await db_js_1.default.personnel.delete({ where: { id } });
        res.json({ message: 'Personnel deleted successfully.' });
    }
    catch (error) {
        next(error);
    }
};
exports.deletePersonnel = deletePersonnel;
