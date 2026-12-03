"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const multer_1 = __importDefault(require("multer"));
const errorHandler = (error, req, res, next) => {
    if (error instanceof jsonwebtoken_1.default.JsonWebTokenError) {
        return res.status(401).json({
            success: false,
            status: "failed",
            message: "Session expired. Login to continue",
            correlationId: req.correlationId,
        });
    }
    if (error instanceof multer_1.default.MulterError) {
        const multerError = error;
        const messages = {
            LIMIT_FILE_SIZE: "File is too large.",
            LIMIT_FILE_COUNT: "Too many files uploaded.",
            LIMIT_UNEXPECTED_FILE: "Unexpected file field or too many files for this field.",
        };
        return res.status(400).json({
            success: false,
            status: "error",
            message: messages[multerError.code] ?? multerError.message,
            correlationId: req.correlationId,
        });
    }
    if (error.code === 11000) {
        const field = Object.keys(error.keyValue || error.keyPattern || {})[0] || "field";
        return res.status(409).json({
            success: false,
            status: "error",
            message: `An account with this ${field} already exists.`,
            correlationId: req.correlationId,
        });
    }
    if (error.name === "ValidationError" && error.errors) {
        return res.status(400).json({
            success: false,
            status: "error",
            message: Object.values(error.errors)
                .map((e) => e.message)
                .join(", "),
            correlationId: req.correlationId,
        });
    }
    if (error.name === "CastError") {
        return res.status(400).json({
            success: false,
            status: "error",
            message: `Invalid ${error.path}: ${String(error.value)}`,
            correlationId: req.correlationId,
        });
    }
    const statusCode = error.statusCode || 500;
    const status = error.status || "error";
    return res.status(statusCode).json({
        success: false,
        status,
        message: error.message || "Something went wrong",
        correlationId: req.correlationId,
    });
};
exports.default = errorHandler;
