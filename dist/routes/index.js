"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const swagger_1 = __importDefault(require("./swagger"));
const registration_1 = __importDefault(require("./business.route/registration"));
const routes = () => {
    const router = (0, express_1.Router)();
    router.get("/", (req, res) => {
        res.status(200).json({
            status: "success",
            message: "PayGrid API is healthy",
        });
    });
    router.use("/api/v1", (0, registration_1.default)());
    router.use("/api-docs", swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(swagger_1.default));
    router.all("/*splat", (req, res) => {
        res.status(404).json({
            message: `This Route ${req.originalUrl} does not exist on this Server`,
        });
    });
    return router;
};
exports.default = routes;
