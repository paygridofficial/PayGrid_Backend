"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const yamljs_1 = __importDefault(require("yamljs"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const resolveSwaggerPath = (fileName) => {
    const sourcePath = path_1.default.resolve(process.cwd(), "src", "docs", "auth.docs", fileName);
    const buildPath = path_1.default.resolve(__dirname, "..", "docs", "auth.docs", fileName);
    return fs_1.default.existsSync(sourcePath) ? sourcePath : buildPath;
};
const authDocs = yamljs_1.default.load(resolveSwaggerPath("auth.yaml"));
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
    openapi: authDocs.openapi ?? "3.0.0",
    info: authDocs.info ?? {
        title: "PayGrid API",
        version: "1.0.0",
        description: "PayGrid API documentation",
    },
    servers: [
        { url: "https://paygrid-backend.onrender.com/api/v1", description: "Production server" },
        { url: "http://localhost:5173/api/v1", description: "Local development server" },
    ],
    paths: {
        ...authDocs.paths,
    },
    tags: mergeUniqueTags(authDocs.tags),
    components: {
        schemas: {
            ...authDocs.components?.schemas,
        },
        responses: {
            ...authDocs.components?.responses,
        },
        securitySchemes: {
            ...authDocs.components?.securitySchemes,
        },
        parameters: {
            ...authDocs.components?.parameters,
        },
    },
};
exports.default = mergedDoc;
