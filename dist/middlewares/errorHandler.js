"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const errorHandler = (error, req, res, next) => {
    if (error instanceof jsonwebtoken_1.default.JsonWebTokenError) {
        return res.status(401).json({
            success: false,
            status: "failed",
            message: "Session expired. Login to continue",
        });
    }
    // Duplicate key (e.g. email already registered)
    if (error.code === 11000) {
        const field = Object.keys(error.keyValue || error.keyPattern || {})[0] || "field";
        return res.status(409).json({
            success: false,
            status: "error",
            message: `An account with this ${field} already exists.`,
        });
    }
    // Mongoose validation errors
    if (error.name === "ValidationError" && error.errors) {
        return res.status(400).json({
            success: false,
            status: "error",
            message: Object.values(error.errors)
                .map((e) => e.message)
                .join(", "),
        });
    }
    // Invalid ObjectId or wrong type
    if (error.name === "CastError") {
        return res.status(400).json({
            success: false,
            status: "error",
            message: `Invalid ${error.path}: ${String(error.value)}`,
        });
    }
    const statusCode = error.statusCode || 500;
    const status = error.status || "error";
    return res.status(statusCode).json({
        success: false,
        status,
        message: error.message || "Something went wrong",
    });
};
exports.default = errorHandler;
