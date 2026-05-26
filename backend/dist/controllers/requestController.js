"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteRequest = exports.updateRequest = exports.createRequest = exports.getRequestById = exports.getRequests = void 0;
const zod_1 = require("zod");
const db_js_1 = __importDefault(require("../config/db.js"));
const requestSchema = zod_1.z.object({
    disasterType: zod_1.z.string().min(2),
    affectedAreaId: zod_1.z.string().uuid(),
    priorityLevel: zod_1.z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).default('MEDIUM'),
    requiredResources: zod_1.z.array(zod_1.z.object({
        type: zod_1.z.enum(['FOOD', 'WATER', 'MEDICAL', 'SHELTER', 'CLOTHING', 'PERSONNEL', 'VEHICLE', 'TOOLS']),
        quantity: zod_1.z.number().positive(),
    })),
    status: zod_1.z.enum(['PENDING', 'APPROVED', 'IN_PROGRESS', 'FULFILLED', 'CANCELLED']).default('PENDING'),
});
const getRequests = async (req, res, next) => {
    try {
        const requests = await db_js_1.default.request.findMany({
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
    }
    catch (error) {
        next(error);
    }
};
exports.getRequests = getRequests;
const getRequestById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const request = await db_js_1.default.request.findUnique({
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
    }
    catch (error) {
        next(error);
    }
};
exports.getRequestById = getRequestById;
const createRequest = async (req, res, next) => {
    try {
        const validatedData = requestSchema.parse(req.body);
        const request = await db_js_1.default.request.create({
            data: {
                disasterType: validatedData.disasterType,
                affectedAreaId: validatedData.affectedAreaId,
                priorityLevel: validatedData.priorityLevel,
                requiredResources: validatedData.requiredResources, // Cast for Prisma Json field
                status: validatedData.status,
            },
        });
        const locationName = await db_js_1.default.location.findUnique({
            where: { id: request.affectedAreaId },
            select: { regionName: true },
        });
        // Alert system regarding new request
        await db_js_1.default.notification.create({
            data: {
                title: `EMERGENCY REQUEST: ${request.priorityLevel}`,
                message: `New disaster relief request created for ${locationName?.regionName || 'Affected Zone'}. Disaster Type: ${request.disasterType}.`,
                type: request.priorityLevel === 'CRITICAL' ? 'ALERT' : 'INFO',
            },
        });
        res.status(201).json(request);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ error: error.errors });
        }
        next(error);
    }
};
exports.createRequest = createRequest;
const updateRequest = async (req, res, next) => {
    try {
        const { id } = req.params;
        const validatedData = requestSchema.parse(req.body);
        const oldRequest = await db_js_1.default.request.findUnique({ where: { id } });
        if (!oldRequest) {
            return res.status(404).json({ error: 'Request not found.' });
        }
        const request = await db_js_1.default.request.update({
            where: { id },
            data: {
                disasterType: validatedData.disasterType,
                affectedAreaId: validatedData.affectedAreaId,
                priorityLevel: validatedData.priorityLevel,
                requiredResources: validatedData.requiredResources,
                status: validatedData.status,
            },
        });
        // Notify users if status changed
        if (oldRequest.status !== request.status) {
            await db_js_1.default.notification.create({
                data: {
                    title: `Request Status Updated`,
                    message: `Relief Request for ${request.disasterType} changed status from ${oldRequest.status} to ${request.status}.`,
                    type: 'INFO',
                },
            });
        }
        res.json(request);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ error: error.errors });
        }
        next(error);
    }
};
exports.updateRequest = updateRequest;
const deleteRequest = async (req, res, next) => {
    try {
        const { id } = req.params;
        const request = await db_js_1.default.request.findUnique({ where: { id } });
        if (!request) {
            return res.status(404).json({ error: 'Request not found.' });
        }
        await db_js_1.default.request.delete({ where: { id } });
        res.json({ message: 'Request deleted successfully.' });
    }
    catch (error) {
        next(error);
    }
};
exports.deleteRequest = deleteRequest;
