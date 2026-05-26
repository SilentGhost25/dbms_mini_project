"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteLocation = exports.updateLocation = exports.createLocation = exports.getLocationById = exports.getLocations = void 0;
const zod_1 = require("zod");
const db_js_1 = __importDefault(require("../config/db.js"));
const locationSchema = zod_1.z.object({
    regionName: zod_1.z.string().min(2),
    gpsCoordinates: zod_1.z.string().min(3),
    populationAffected: zod_1.z.number().int().nonnegative().default(0),
    riskLevel: zod_1.z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
    status: zod_1.z.enum(['SAFE', 'WARNING', 'ACTIVE_DISASTER']),
});
const getLocations = async (req, res, next) => {
    try {
        const locations = await db_js_1.default.location.findMany({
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
    }
    catch (error) {
        next(error);
    }
};
exports.getLocations = getLocations;
const getLocationById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const location = await db_js_1.default.location.findUnique({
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
    }
    catch (error) {
        next(error);
    }
};
exports.getLocationById = getLocationById;
const createLocation = async (req, res, next) => {
    try {
        const validatedData = locationSchema.parse(req.body);
        const existing = await db_js_1.default.location.findFirst({
            where: { regionName: validatedData.regionName },
        });
        if (existing) {
            return res.status(400).json({ error: 'Location with this region name already exists.' });
        }
        const location = await db_js_1.default.location.create({
            data: validatedData,
        });
        // Create system notification
        await db_js_1.default.notification.create({
            data: {
                title: `New Region Tracked: ${location.regionName}`,
                message: `A new disaster tracking zone has been registered. Risk level: ${location.riskLevel}. Status: ${location.status}.`,
                type: 'INFO',
            },
        });
        res.status(201).json(location);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ error: error.errors });
        }
        next(error);
    }
};
exports.createLocation = createLocation;
const updateLocation = async (req, res, next) => {
    try {
        const { id } = req.params;
        const validatedData = locationSchema.parse(req.body);
        const location = await db_js_1.default.location.update({
            where: { id },
            data: validatedData,
        });
        // If active disaster or critical risk, generate alert notification
        if (location.status === 'ACTIVE_DISASTER' || location.riskLevel === 'CRITICAL') {
            await db_js_1.default.notification.create({
                data: {
                    title: `CRISIS ALERT: ${location.regionName}`,
                    message: `Region status elevated to ${location.status} with ${location.riskLevel} risk level. Affected population: ${location.populationAffected}.`,
                    type: 'ALERT',
                },
            });
        }
        res.json(location);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ error: error.errors });
        }
        next(error);
    }
};
exports.updateLocation = updateLocation;
const deleteLocation = async (req, res, next) => {
    try {
        const { id } = req.params;
        const location = await db_js_1.default.location.findUnique({ where: { id } });
        if (!location) {
            return res.status(404).json({ error: 'Location not found.' });
        }
        await db_js_1.default.location.delete({ where: { id } });
        res.json({ message: 'Location deleted successfully.' });
    }
    catch (error) {
        next(error);
    }
};
exports.deleteLocation = deleteLocation;
