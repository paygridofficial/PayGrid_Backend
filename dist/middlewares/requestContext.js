"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const crypto_1 = require("crypto");
const requestContextMiddleware = (req, res, next) => {
    const correlationIdHeader = req.header("x-correlation-id");
    const correlationId = correlationIdHeader?.trim() || (0, crypto_1.randomUUID)();
    req.correlationId = correlationId;
    res.setHeader("x-correlation-id", correlationId);
    next();
};
exports.default = requestContextMiddleware;
