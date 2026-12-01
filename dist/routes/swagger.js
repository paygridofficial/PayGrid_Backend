"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const yamljs_1 = __importDefault(require("yamljs"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const resolveSwaggerPath = (fileName) => {
    const sourcePath = path_1.default.resolve(process.cwd(), "src", "docs", "business", fileName);
    const buildPath = path_1.default.resolve(__dirname, "..", "docs", "business", fileName);
    return fs_1.default.existsSync(sourcePath) ? sourcePath : buildPath;
};
const businessRegDoc = yamljs_1.default.load(resolveSwaggerPath("registration.yaml"));
const mergeUniqueTags = (...tagGroups) => {
    const tagMap = new Map();
    for (const group of tagGroups) {
        for (const tag of group ?? []) {
            if (!tagMap.has(tag.name)) {
                tagMap.set(tag.name, tag);
            }
        }
    }
    return Array.from(tagMap.values());
};
const mergedDoc = {
    openapi: businessRegDoc.openapi ?? "3.0.0",
    info: businessRegDoc.info ?? {
        title: "PayGrid API",
        version: "1.0.0",
        description: "PayGrid API documentation",
    },
    servers: [
        { url: "https://paygrid-backend.onrender.com/api/v1", description: "Production server" },
        { url: "http://localhost:5173/api/v1", description: "Local development server" },
    ],
    paths: {
        ...businessRegDoc.paths,
    },
    tags: mergeUniqueTags(businessRegDoc.tags),
    components: {
        schemas: {
            ...businessRegDoc.components?.schemas,
        },
        responses: {
            ...businessRegDoc.components?.responses,
        },
        securitySchemes: {
            ...businessRegDoc.components?.securitySchemes,
        },
        parameters: {
            ...businessRegDoc.components?.parameters,
        },
    },
};
exports.default = mergedDoc;
