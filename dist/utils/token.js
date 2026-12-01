"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateToken = generateToken;
exports.verifyToken = verifyToken;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const environment_1 = __importDefault(require("../config/environment"));
const JWT_ALGORITHM = "HS256";
function generateToken(payload) {
    const secret = environment_1.default.auth.jwtKey;
    if (!secret)
        throw new Error("JWT key is not configured.");
    return jsonwebtoken_1.default.sign(payload, secret, {
        algorithm: JWT_ALGORITHM,
        expiresIn: "1d",
    });
}
function verifyToken(token) {
    const secret = environment_1.default.auth.jwtKey;
    if (!secret)
        throw new Error("JWT key is not configured.");
    const decodedToken = jsonwebtoken_1.default.verify(token, secret, {
        algorithms: [JWT_ALGORITHM],
    });
    return { id: String(decodedToken.id) };
}
