"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = void 0;
const zod_1 = require("zod");
const validationError_1 = __importDefault(require("../validations/validationError"));
const validate = (data, schema) => {
    try {
        const result = schema.safeParse(data);
        if (!result.success) {
            const errorMap = new Map();
            for (const issue of result.error.issues) {
                const path = issue.path.join('.');
                if (!errorMap.has(path)) {
                    errorMap.set(path, issue.message);
                }
            }
            const formatted = Array.from(errorMap.entries()).map(([path, message]) => ({
                path,
                message
            }));
            throw new validationError_1.default(formatted);
        }
        return result.data;
    }
    catch (error) {
        if (error instanceof zod_1.ZodError) {
            const errorMap = new Map();
            for (const issue of error.issues) {
                const path = issue.path.join('.');
                if (!errorMap.has(path)) {
                    errorMap.set(path, issue.message);
                }
            }
            const formatted = Array.from(errorMap.entries()).map(([path, message]) => ({
                path,
                message
            }));
            throw new validationError_1.default(formatted);
        }
        throw error;
    }
};
exports.validate = validate;
exports.default = exports.validate;
