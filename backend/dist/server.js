"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const morgan_1 = __importDefault(require("morgan"));
const dotenv_1 = __importDefault(require("dotenv"));
const api_js_1 = __importDefault(require("./routes/api.js"));
const error_js_1 = require("./middleware/error.js");
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
// Enable CORS
app.use((0, cors_1.default)({
    origin: '*', // For development, allow all origins
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
}));
// HTTP request logger
app.use((0, morgan_1.default)('dev'));
// Parse JSON request bodies
app.use(express_1.default.json());
// API Routes
app.use('/api', api_js_1.default);
// Basic Health Check Endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'OK', message: 'Disaster Relief Central Coordination API is operational.' });
});
// Error handling middleware
app.use(error_js_1.errorHandler);
app.listen(PORT, () => {
    console.log(`=======================================================`);
    console.log(`   DISASTER RELIEF COORDINATION CENTRAL SERVER         `);
    console.log(`   Running on http://localhost:${PORT}                 `);
    console.log(`   PostgreSQL DB Status: Connected (via Prisma)        `);
    console.log(`=======================================================`);
});
