"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.login = exports.register = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const zod_1 = require("zod");
const db_js_1 = __importDefault(require("../config/db.js"));
const JWT_SECRET = process.env.JWT_SECRET || 'disaster_relief_super_secret_jwt_key_2026';
const registerSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string().min(6),
    name: zod_1.z.string().min(2),
    role: zod_1.z.enum(['ADMIN', 'COORDINATOR', 'FIELD_OFFICER', 'VOLUNTEER']),
});
const loginSchema = zod_1.z.object({
    email: zod_1.z.string().email(),
    password: zod_1.z.string(),
});
const register = async (req, res, next) => {
    try {
        const validatedData = registerSchema.parse(req.body);
        const existingUser = await db_js_1.default.user.findUnique({
            where: { email: validatedData.email },
        });
        if (existingUser) {
            return res.status(400).json({ error: 'User with this email already exists.' });
        }
        const hashedPassword = await bcryptjs_1.default.hash(validatedData.password, 10);
        const user = await db_js_1.default.user.create({
            data: {
                email: validatedData.email,
                password: hashedPassword,
                name: validatedData.name,
                role: validatedData.role,
            },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                createdAt: true,
            },
        });
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        // If registered as field officer or volunteer, automatically scaffold a personnel profile
        if (user.role === 'FIELD_OFFICER' || user.role === 'VOLUNTEER') {
            // Find a default region
            const defaultRegion = await db_js_1.default.location.findFirst();
            if (defaultRegion) {
                await db_js_1.default.personnel.create({
                    data: {
                        name: user.name,
                        skills: user.role === 'FIELD_OFFICER' ? 'Coordination, Operations' : 'General Support',
                        assignedRegionId: defaultRegion.id,
                        contactDetails: 'Pending Contact Update',
                        userId: user.id,
                    },
                });
            }
        }
        res.status(201).json({ user, token });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ error: error.errors });
        }
        next(error);
    }
};
exports.register = register;
const login = async (req, res, next) => {
    try {
        const validatedData = loginSchema.parse(req.body);
        const user = await db_js_1.default.user.findUnique({
            where: { email: validatedData.email },
        });
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }
        const isPasswordValid = await bcryptjs_1.default.compare(validatedData.password, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }
        const token = jsonwebtoken_1.default.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
        res.json({
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
            },
            token,
        });
    }
    catch (error) {
        if (error instanceof zod_1.z.ZodError) {
            return res.status(400).json({ error: error.errors });
        }
        next(error);
    }
};
exports.login = login;
const getMe = async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({ error: 'Not authenticated.' });
        }
        const user = await db_js_1.default.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                email: true,
                name: true,
                role: true,
                createdAt: true,
                personnel: {
                    select: {
                        id: true,
                        skills: true,
                        availability: true,
                        contactDetails: true,
                        assignedRegion: {
                            select: {
                                id: true,
                                regionName: true,
                            },
                        },
                    },
                },
            },
        });
        if (!user) {
            return res.status(404).json({ error: 'User not found.' });
        }
        res.json({ user });
    }
    catch (error) {
        next(error);
    }
};
exports.getMe = getMe;
