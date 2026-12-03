"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadImagesToCloudinary = exports.deleteImageFromCloudinary = exports.uploadImageToCloudinary = void 0;
const cloudinary_1 = require("cloudinary");
const logger_1 = __importDefault(require("./logger"));
const environment_1 = __importDefault(require("../config/environment"));
cloudinary_1.v2.config({
    cloud_name: environment_1.default.cloudinary.cloudName,
    api_key: environment_1.default.cloudinary.apiKey,
    api_secret: environment_1.default.cloudinary.apiSecret,
});
const assertCloudinaryConfig = () => {
    if (!environment_1.default.cloudinary.cloudName ||
        !environment_1.default.cloudinary.apiKey ||
        !environment_1.default.cloudinary.apiSecret) {
        logger_1.default.error("Cloudinary is not configured.");
        throw new Error("Image upload service is not configured.");
    }
};
const uploadImageToCloudinary = (buffer, folder = environment_1.default.cloudinary.profileFolder) => {
    assertCloudinaryConfig();
    return new Promise((resolve, reject) => {
        const stream = cloudinary_1.v2.uploader.upload_stream({ folder, resource_type: "image" }, (error, result) => {
            if (error || !result) {
                logger_1.default.error("Cloudinary upload failed.", error);
                return reject(error ?? new Error("Cloudinary upload failed."));
            }
            resolve({ url: result.secure_url, public_id: result.public_id });
        });
        stream.end(buffer);
    });
};
exports.uploadImageToCloudinary = uploadImageToCloudinary;
const deleteImageFromCloudinary = async (publicId) => {
    assertCloudinaryConfig();
    const result = await cloudinary_1.v2.uploader.destroy(publicId, { resource_type: "image" });
    if (!["ok", "not found"].includes(result.result)) {
        logger_1.default.error("Cloudinary image delete failed.", { result: result.result, publicId });
        throw new Error(`Cloudinary asset deletion failed: ${result.result}`);
    }
};
exports.deleteImageFromCloudinary = deleteImageFromCloudinary;
const uploadImagesToCloudinary = async (files, folder) => {
    const uploaded = [];
    try {
        for (const file of files) {
            uploaded.push(await (0, exports.uploadImageToCloudinary)(file.buffer, folder));
        }
        return uploaded;
    }
    catch (error) {
        await Promise.allSettled(uploaded.map((img) => (0, exports.deleteImageFromCloudinary)(img.public_id)));
        throw error;
    }
};
exports.uploadImagesToCloudinary = uploadImagesToCloudinary;
