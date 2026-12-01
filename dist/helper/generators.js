"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateReference = exports.generateOtp = void 0;
const crypto_1 = require("crypto");
const generateOtp = async () => {
    return (0, crypto_1.randomInt)(0, 1_000_000).toString().padStart(6, "0");
};
exports.generateOtp = generateOtp;
const generateReference = async () => {
    const alphaNumeric = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = (0, crypto_1.randomBytes)(12);
    let reference = "";
    for (const byte of bytes) {
        reference += alphaNumeric[byte % alphaNumeric.length];
    }
    return reference;
};
exports.generateReference = generateReference;
