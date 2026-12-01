"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const domain_1 = __importDefault(require("./domain"));
class ValidationError extends domain_1.default {
    errors;
    constructor(errors) {
        super(errors[0].message, null, { errors }, false);
        this.name = 'ValidationError';
        this.errors = errors;
    }
}
exports.default = ValidationError;
