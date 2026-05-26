"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteResource = exports.updateResource = exports.createResource = exports.getResourceById = exports.getResources = void 0;
const zod_1 = require("zod");
const db_js_1 = __importDefault(require("../config/db.js"));
const client_1 = require("@prisma/client");
const resourceSchema = zod_1.z.object({
    type: zod_1.z.enum(['FOOD', 'WATER', 'MEDICAL', 'SHELTER', 'CLOTHING', 'PERSONNEL', 'VEHICLE', 'TOOLS']),
    quantity: zod_1.z.number().nonnegative(),
    unit: zod_1.z.string().min(1),
    locationId: zod_1.z.string().uuid(),
    status: zod_1.z.enum(['AVAILABLE', 'ALLOCATED', 'EXPIRED', 'LOW_STOCK']).default('AVAILABLE'),
    expiryDate: zod_1.z.string().optional().nullable(),
});
const getResources = async (req, res, next) => {
    try {
        const resources = await db_js_1.default.resource.findMany({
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
    }
    catch (error) {
        next(error);
    }
};
exports.getResources = getResources;
const getResourceById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const resource = await db_js_1.default.resource.findUnique({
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
    }
    catch (error) {
        next(error);
    }
};
exports.getResourceById = getResourceById;
const createResource = async (req, res, next) => {
    try {
        const validatedData = resourceSchema.parse(req.body);
        const resource = await db_js_1.default.resource.create({
            data: {
                type: validatedData.type,
                quantity: validatedData.quantity,
                unit: validatedData.unit,
                locationId: validatedData.locationId,
                status: validatedData.quantity < 20 ? client_1.ResourceStatus.LOW_STOCK : validatedData.status,
                expiryDate: validatedData.expiryDate ? new Date(validatedData.expiryDate) : null,
            },
        });
        // Write to audit logs
        await db_js_1.default.inventoryLog.create({
            data: {
                resourceId: resource.id,
                actionType: 'ADD',
                quantityChanged: resource.quantity,
                performedById: req.user?.id,
            },
        });
        // Generate notification if low stock
        if (resource.quantity < 20) {
            const locationName = await db_js_1.default.location.findUnique({
                where: { id: resource.locationId },
                select: { regionName: true },
            });
            await db_js_1.default.notification.create({
                data: {
                    title: `Low Stock Level Warning`,
                    message: `Newly added resource ${resource.type} at ${locationName?.regionName || 'Warehouse'} is low in stock: only ${resource.quantity} ${resource.unit} registered.`,
                    type: 'WARNING',
                },
            });
        }
        res.status(201).json(resource);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ error: error.errors });
        }
        next(error);
    }
};
exports.createResource = createResource;
const updateResource = async (req, res, next) => {
    try {
        const { id } = req.params;
        const validatedData = resourceSchema.parse(req.body);
        const oldResource = await db_js_1.default.resource.findUnique({ where: { id } });
        if (!oldResource) {
            return res.status(404).json({ error: 'Resource not found.' });
        }
        const qtyDiff = validatedData.quantity - oldResource.quantity;
        const resource = await db_js_1.default.resource.update({
            where: { id },
            data: {
                type: validatedData.type,
                quantity: validatedData.quantity,
                unit: validatedData.unit,
                locationId: validatedData.locationId,
                status: validatedData.quantity < 20 ? client_1.ResourceStatus.LOW_STOCK : validatedData.status,
                expiryDate: validatedData.expiryDate ? new Date(validatedData.expiryDate) : null,
            },
        });
        // If quantity changed, log in audit history
        if (qtyDiff !== 0) {
            await db_js_1.default.inventoryLog.create({
                data: {
                    resourceId: resource.id,
                    actionType: qtyDiff > 0 ? 'ADD' : 'CONSUME',
                    quantityChanged: qtyDiff,
                    performedById: req.user?.id,
                },
            });
        }
        // Trigger warning notifications if quantity slips below threshold
        if (resource.quantity < 20 && oldResource.quantity >= 20) {
            const locationName = await db_js_1.default.location.findUnique({
                where: { id: resource.locationId },
                select: { regionName: true },
            });
            await db_js_1.default.notification.create({
                data: {
                    title: `Resource Depleted Alert: ${resource.type}`,
                    message: `Resource at region ${locationName?.regionName || 'Warehouse'} slipped under safety threshold. Status: LOW_STOCK. Available: ${resource.quantity} ${resource.unit}.`,
                    type: 'WARNING',
                },
            });
        }
        res.json(resource);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ error: error.errors });
        }
        next(error);
    }
};
exports.updateResource = updateResource;
const deleteResource = async (req, res, next) => {
    try {
        const { id } = req.params;
        const resource = await db_js_1.default.resource.findUnique({ where: { id } });
        if (!resource) {
            return res.status(404).json({ error: 'Resource not found.' });
        }
        await db_js_1.default.resource.delete({ where: { id } });
        res.json({ message: 'Resource deleted successfully.' });
    }
    catch (error) {
        next(error);
    }
};
exports.deleteResource = deleteResource;
