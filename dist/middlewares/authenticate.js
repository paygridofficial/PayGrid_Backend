"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = void 0;
const environment_1 = __importDefault(require("../config/environment"));
const token_1 = require("../utils/token");
const auth_1 = __importDefault(require("../models/auth.model/auth"));
const httpError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};
const authenticate = async (req, _res, next) => {
    const authorizationHeader = req.header("authorization");
    if (!authorizationHeader || !authorizationHeader.startsWith("Bearer ")) {
        return next(httpError("A valid Bearer token is required.", 401));
    }
    if (!environment_1.default.auth.jwtKey) {
        return next(httpError("Authentication is not configured.", 500));
    }
    const token = authorizationHeader.slice(7).trim();
    try {
        const payload = (0, token_1.verifyToken)(token);
        const business = await auth_1.default.findById(payload.id);
        if (!business) {
            return next(httpError("The authenticated business account could not be found.", 401));
        }
        req.user = business;
        next();
    }
    catch (error) {
        next(error);
    }
};
exports.authenticate = authenticate;
exports.default = exports.authenticate;
