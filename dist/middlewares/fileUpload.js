"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.complaintImageFields = exports.complaintImageUpload = exports.productImageUpload = exports.profileImageUpload = exports.requireFiles = exports.createFileUpload = exports.imageMimeTypes = void 0;
const multer_1 = __importDefault(require("multer"));
const BYTES_PER_MB = 1024 * 1024;
exports.imageMimeTypes = ["image/jpeg", "image/png", "image/webp"];
const badRequest = (message) => {
    const error = new Error(message);
    error.statusCode = 400;
    return error;
};
const createFileUpload = ({ allowedMimeTypes = exports.imageMimeTypes, maxFileSizeMb = 5, maxFiles = 5, } = {}) => {
    const allowedTypes = new Set(allowedMimeTypes);
    const fileFilter = (_req, file, cb) => {
        if (allowedTypes.has(file.mimetype)) {
            cb(null, true);
            return;
        }
        cb(badRequest("Unsupported file type. Only JPEG, PNG and WebP images are allowed."));
    };
    return (0, multer_1.default)({
        storage: multer_1.default.memoryStorage(),
        fileFilter,
        limits: { fileSize: maxFileSizeMb * BYTES_PER_MB, files: maxFiles },
    });
};
exports.createFileUpload = createFileUpload;
const requireFiles = (fields) => (req, _res, next) => {
    if (!fields) {
        const files = req.files;
        const hasFiles = req.file || (Array.isArray(files) && files.length > 0);
        return hasFiles ? next() : next(badRequest("At least one image is required."));
    }
    const grouped = (req.files ?? {});
    for (const field of fields) {
        if (!grouped[field] || grouped[field].length === 0) {
            return next(badRequest(`At least one image is required for "${field}".`));
        }
    }
    next();
};
exports.requireFiles = requireFiles;
exports.profileImageUpload = (0, exports.createFileUpload)({ maxFileSizeMb: 2, maxFiles: 1 });
exports.productImageUpload = (0, exports.createFileUpload)({ maxFileSizeMb: 5, maxFiles: 3 });
exports.complaintImageUpload = (0, exports.createFileUpload)({ maxFileSizeMb: 5, maxFiles: 6 });
exports.complaintImageFields = [
    { name: "orderedProducts", maxCount: 3 },
    { name: "deliveredProducts", maxCount: 3 },
];
