import YAML from "yamljs";
import fs from "fs";
import path from "path";

type Tag = { name: string; description?: string };

const resolveSwaggerPath = (fileName: string): string => {
  const sourcePath = path.resolve(process.cwd(), "src", "docs", "business", fileName);
  const buildPath = path.resolve(__dirname, "..", "docs", "business", fileName);

  return fs.existsSync(sourcePath) ? sourcePath : buildPath;
};

const businessRegDoc = YAML.load(resolveSwaggerPath("registration.yaml"));

const mergeUniqueTags = (...tagGroups: Array<Tag[] | undefined>): Tag[] => {
  const tagMap = new Map<string, Tag>();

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

export default mergedDoc;
