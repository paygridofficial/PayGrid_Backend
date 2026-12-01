"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
class DomainError extends Error {
    error_name = 'domain_error';
    success;
    internal;
    httpCode = 400;
    data;
    constructor(message, error, data, success = false) {
        super(message);
        this.internal = error;
        this.data = data;
        this.success = success;
    }
    getStatus() {
        return this.success;
    }
    getInternalError() {
        return this.internal;
    }
    getHttpCode() {
        return this.httpCode;
    }
    getData() {
        return this.data;
    }
    getName() {
        return this.error_name;
    }
}
exports.default = DomainError;
