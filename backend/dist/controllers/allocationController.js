"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteAllocation = exports.getAutoAllocationSuggestions = exports.deliverAllocation = exports.dispatchAllocation = exports.createAllocation = exports.getAllocations = void 0;
const zod_1 = require("zod");
const db_js_1 = __importDefault(require("../config/db.js"));
const client_1 = require("@prisma/client");
const allocationSchema = zod_1.z.object({
    requestId: zod_1.z.string().uuid(),
    resourceId: zod_1.z.string().uuid(),
    assignedPersonnelId: zod_1.z.string().uuid().optional().nullable(),
    quantityAllocated: zod_1.z.number().positive(),
    dispatchStatus: zod_1.z.enum(['PENDING', 'DISPATCHED', 'DELIVERED', 'RETURNED']).default('PENDING'),
});
const getAllocations = async (req, res, next) => {
    try {
        const allocations = await db_js_1.default.allocation.findMany({
            orderBy: { allocatedAt: 'desc' },
            include: {
                request: {
                    include: {
                        affectedArea: true,
                    },
                },
                resource: {
                    include: {
                        location: true,
                    },
                },
                assignedPersonnel: true,
            },
        });
        res.json(allocations);
    }
    catch (error) {
        next(error);
    }
};
exports.getAllocations = getAllocations;
const createAllocation = async (req, res, next) => {
    try {
        const validatedData = allocationSchema.parse(req.body);
        // 1. Verify resource exists and has enough quantity available
        const resource = await db_js_1.default.resource.findUnique({
            where: { id: validatedData.resourceId },
        });
        if (!resource) {
            return res.status(404).json({ error: 'Resource not found.' });
        }
        if (resource.quantity < validatedData.quantityAllocated) {
            return res.status(400).json({ error: `Insufficient stock. Requested: ${validatedData.quantityAllocated}, Available: ${resource.quantity} ${resource.unit}.` });
        }
        // 2. Create allocation
        const allocation = await db_js_1.default.allocation.create({
            data: {
                requestId: validatedData.requestId,
                resourceId: validatedData.resourceId,
                assignedPersonnelId: validatedData.assignedPersonnelId || null,
                quantityAllocated: validatedData.quantityAllocated,
                dispatchStatus: validatedData.dispatchStatus,
            },
        });
        // 3. Mark personnel as unavailable if assigned to a pending dispatch
        if (allocation.assignedPersonnelId && allocation.dispatchStatus === 'PENDING') {
            await db_js_1.default.personnel.update({
                where: { id: allocation.assignedPersonnelId },
                data: { availability: false },
            });
        }
        res.status(201).json(allocation);
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ error: error.errors });
        }
        next(error);
    }
};
exports.createAllocation = createAllocation;
// Dispatch logic (matches PGSQL Stored Procedure `sp_dispatch_resource`)
const dispatchAllocation = async (req, res, next) => {
    try {
        const { id } = req.params;
        const allocation = await db_js_1.default.allocation.findUnique({
            where: { id },
            include: { resource: true },
        });
        if (!allocation) {
            return res.status(404).json({ error: 'Allocation not found.' });
        }
        if (allocation.dispatchStatus !== 'PENDING') {
            return res.status(400).json({ error: `Allocation cannot be dispatched from status: ${allocation.dispatchStatus}.` });
        }
        // Double check stock quantity
        if (allocation.resource.quantity < allocation.quantityAllocated) {
            return res.status(400).json({ error: 'Insufficient inventory to perform dispatch.' });
        }
        // Transaction execution
        const updated = await db_js_1.default.$transaction(async (tx) => {
            // 1. Subtract quantity from resource
            await tx.resource.update({
                where: { id: allocation.resourceId },
                data: {
                    quantity: { decrement: allocation.quantityAllocated },
                },
            });
            // 2. Update allocation status
            const updatedAlloc = await tx.allocation.update({
                where: { id },
                data: {
                    dispatchStatus: client_1.DispatchStatus.DISPATCHED,
                },
            });
            // 3. Mark request as IN_PROGRESS
            await tx.request.update({
                where: { id: allocation.requestId },
                data: { status: client_1.RequestStatus.IN_PROGRESS },
            });
            // 4. Log change
            await tx.inventoryLog.create({
                data: {
                    resourceId: allocation.resourceId,
                    actionType: 'DISPATCH',
                    quantityChanged: -allocation.quantityAllocated,
                    performedById: req.user?.id,
                },
            });
            return updatedAlloc;
        });
        res.json({ message: 'Resource allocation successfully dispatched.', allocation: updated });
    }
    catch (error) {
        next(error);
    }
};
exports.dispatchAllocation = dispatchAllocation;
// Complete Delivery (matches PGSQL Stored Procedure `sp_complete_delivery`)
const deliverAllocation = async (req, res, next) => {
    try {
        const { id } = req.params;
        const allocation = await db_js_1.default.allocation.findUnique({
            where: { id },
        });
        if (!allocation) {
            return res.status(404).json({ error: 'Allocation not found.' });
        }
        const updated = await db_js_1.default.$transaction(async (tx) => {
            // 1. Update dispatch status to DELIVERED
            const updatedAlloc = await tx.allocation.update({
                where: { id },
                data: { dispatchStatus: client_1.DispatchStatus.DELIVERED },
            });
            // 2. Release assigned personnel availability
            if (allocation.assignedPersonnelId) {
                await tx.personnel.update({
                    where: { id: allocation.assignedPersonnelId },
                    data: { availability: true },
                });
            }
            // 3. Check if all other allocations for this request are fulfilled
            const totalRequestAllocations = await tx.allocation.findMany({
                where: { requestId: allocation.requestId },
            });
            const unfulfilled = totalRequestAllocations.filter((a) => a.dispatchStatus !== client_1.DispatchStatus.DELIVERED);
            if (unfulfilled.length === 0) {
                // Mark request as FULFILLED
                await tx.request.update({
                    where: { id: allocation.requestId },
                    data: { status: client_1.RequestStatus.FULFILLED },
                });
                // System notification
                await tx.notification.create({
                    data: {
                        title: `Crisis Fulfilled`,
                        message: `All allocations have been successfully delivered. Emergency request has been marked FULFILLED.`,
                        type: 'INFO',
                    },
                });
            }
            return updatedAlloc;
        });
        res.json({ message: 'Resource allocation successfully marked as DELIVERED.', allocation: updated });
    }
    catch (error) {
        next(error);
    }
};
exports.deliverAllocation = deliverAllocation;
// Auto-Allocation Suggestions Engine (Advanced Algorithm)
const getAutoAllocationSuggestions = async (req, res, next) => {
    try {
        const { requestId } = req.query;
        if (!requestId) {
            return res.status(400).json({ error: 'Request ID is required for allocation matching.' });
        }
        const request = await db_js_1.default.request.findUnique({
            where: { id: requestId },
            include: { affectedArea: true },
        });
        if (!request) {
            return res.status(404).json({ error: 'Emergency request not found.' });
        }
        // Required resources from request JSON
        const required = request.requiredResources;
        const suggestions = [];
        // Loop through required resources
        for (const item of required) {
            // Find matches: available resource with exact type, preferably closest to location
            const matchingResources = await db_js_1.default.resource.findMany({
                where: {
                    type: item.type,
                    quantity: { gt: 0 },
                    status: client_1.ResourceStatus.AVAILABLE,
                },
                include: { location: true },
                orderBy: [
                    // Sort by whether it is in the same location first (matching locationId)
                    { locationId: 'desc' },
                    { quantity: 'desc' },
                ],
            });
            // Find available personnel in that region or adjacent
            const matchingPersonnel = await db_js_1.default.personnel.findFirst({
                where: {
                    availability: true,
                    assignedRegionId: request.affectedAreaId,
                },
            }) || await db_js_1.default.personnel.findFirst({
                where: {
                    availability: true,
                },
            });
            if (matchingResources.length > 0) {
                const bestResource = matchingResources[0];
                const quantityToAllocate = Math.min(item.quantity, bestResource.quantity);
                suggestions.push({
                    requiredType: item.type,
                    requiredQuantity: item.quantity,
                    suggestedResource: {
                        id: bestResource.id,
                        type: bestResource.type,
                        quantityAvailable: bestResource.quantity,
                        unit: bestResource.unit,
                        location: bestResource.location.regionName,
                    },
                    suggestedPersonnel: matchingPersonnel ? {
                        id: matchingPersonnel.id,
                        name: matchingPersonnel.name,
                        skills: matchingPersonnel.skills,
                    } : null,
                    allocatedQuantity: quantityToAllocate,
                    matchStatus: quantityToAllocate >= item.quantity ? 'FULL_MATCH' : 'PARTIAL_MATCH',
                });
            }
            else {
                suggestions.push({
                    requiredType: item.type,
                    requiredQuantity: item.quantity,
                    suggestedResource: null,
                    suggestedPersonnel: null,
                    allocatedQuantity: 0,
                    matchStatus: 'NO_STOCK_AVAILABLE',
                });
            }
        }
        res.json({
            requestDetails: {
                id: request.id,
                disasterType: request.disasterType,
                regionName: request.affectedArea.regionName,
            },
            suggestions,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getAutoAllocationSuggestions = getAutoAllocationSuggestions;
const deleteAllocation = async (req, res, next) => {
    try {
        const { id } = req.params;
        const allocation = await db_js_1.default.allocation.findUnique({ where: { id } });
        if (!allocation) {
            return res.status(404).json({ error: 'Allocation not found.' });
        }
        // Release personnel if it was pending dispatch
        if (allocation.assignedPersonnelId && allocation.dispatchStatus === 'PENDING') {
            await db_js_1.default.personnel.update({
                where: { id: allocation.assignedPersonnelId },
                data: { availability: true },
            });
        }
        await db_js_1.default.allocation.delete({ where: { id } });
        res.json({ message: 'Allocation deleted successfully.' });
    }
    catch (error) {
        next(error);
    }
};
exports.deleteAllocation = deleteAllocation;
