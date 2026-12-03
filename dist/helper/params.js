"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getParamString = void 0;
const getParamString = (param, name) => {
    if (!param)
        throw new Error(`${name} is required`);
    return Array.isArray(param) ? param[0] : param;
};
exports.getParamString = getParamString;
