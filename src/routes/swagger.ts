import YAML from "yamljs";
import fs from "fs";
import path from "path";

type Tag = { name: string; description?: string };

const resolveSwaggerPath = (fileName: string): string => {
  const candidates = [
    path.resolve(process.cwd(), "src", "docs", fileName),
    path.resolve(process.cwd(), "docs", fileName),
    path.resolve(__dirname, "..", "docs", fileName),
    path.resolve(__dirname, "..", "..", "src", "docs", fileName),
    path.resolve(__dirname, "..", "..", "docs", fileName),
  ];

  const foundPath = candidates.find((candidate) => fs.existsSync(candidate));
  if (!foundPath) {
    throw new Error(
      `Swagger YAML file "${fileName}" not found. Checked:\n${candidates.join("\n")}`
    );
  }

  return foundPath;
};

const authDocs = YAML.load(resolveSwaggerPath("auth.yaml")) ?? {};
const kycDocs = YAML.load(resolveSwaggerPath("kyc.yaml")) ?? {};
const transactionDocs = YAML.load(resolveSwaggerPath("transaction.yaml")) ?? {};
const disputeDocs = YAML.load(resolveSwaggerPath("dispute.yaml")) ?? {};
const payoutDocs = YAML.load(resolveSwaggerPath("payout.yaml")) ?? {};
const overviewDocs = YAML.load(resolveSwaggerPath("overview.yaml")) ?? {};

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
  openapi: "3.0.0",
  info: {
    title: "PayGrid API",
    version: "1.0.0",
    description: "PayGrid API documentation",
  },
  servers: [
    { url: "https://paygrid-backend.onrender.com/api/v1", description: "Production server" },
    { url: "http://localhost:3000/api/v1", description: "Local development server" },
  ],
  paths: {
    ...authDocs.paths,
    ...kycDocs.paths,
    ...transactionDocs.paths,
    ...disputeDocs.paths,
    ...payoutDocs.paths,
    ...overviewDocs.paths,
  },
  tags: mergeUniqueTags(
    authDocs.tags,
    kycDocs.tags,
    transactionDocs.tags,
    disputeDocs.tags,
    payoutDocs.tags,
    overviewDocs.tags,
  ),
  components: {
    schemas: {
      ...authDocs.components?.schemas,
      ...kycDocs.components?.schemas,
      ...transactionDocs.components?.schemas,
      ...disputeDocs.components?.schemas,
      ...payoutDocs.components?.schemas,
      ...overviewDocs.components?.schemas,
    },
    responses: {
      ...authDocs.components?.responses,
      ...kycDocs.components?.responses,
      ...transactionDocs.components?.responses,
      ...disputeDocs.components?.responses,
      ...payoutDocs.components?.responses,
      ...overviewDocs.components?.responses,
    },
    securitySchemes: {
      ...authDocs.components?.securitySchemes,
      ...kycDocs.components?.securitySchemes,
      ...transactionDocs.components?.securitySchemes,
      ...disputeDocs.components?.securitySchemes,
      ...payoutDocs.components?.securitySchemes,
      ...overviewDocs.components?.securitySchemes,
    },
    parameters: {
      ...authDocs.components?.parameters,
      ...kycDocs.components?.parameters,
      ...transactionDocs.components?.parameters,
      ...disputeDocs.components?.parameters,
      ...payoutDocs.components?.parameters,
      ...overviewDocs.components?.parameters,
    },
  },
};

export default mergedDoc;
