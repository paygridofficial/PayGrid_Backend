import multer, { FileFilterCallback } from "multer";
import type { Request, Response, NextFunction } from "express";

const BYTES_PER_MB = 1024 * 1024;

export const imageMimeTypes = ["image/jpeg", "image/png", "image/webp"] as const;

type FileUploadOptions = {
  allowedMimeTypes?: readonly string[];
  maxFileSizeMb?: number;
  maxFiles?: number;
};

const badRequest = (message: string) => {
  const error = new Error(message) as Error & { statusCode: number };
  error.statusCode = 400;
  return error;
};

export const createFileUpload = ({
  allowedMimeTypes = imageMimeTypes,
  maxFileSizeMb = 5,
  maxFiles = 5,
}: FileUploadOptions = {}): multer.Multer => {
  const allowedTypes = new Set(allowedMimeTypes);

  const fileFilter = (
    _req: Request,
    file: Express.Multer.File,
    cb: FileFilterCallback
  ): void => {
    if (allowedTypes.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(badRequest("Unsupported file type. Only JPEG, PNG and WebP images are allowed."));
  };

  return multer({
    storage: multer.memoryStorage(),
    fileFilter,
    limits: { fileSize: maxFileSizeMb * BYTES_PER_MB, files: maxFiles },
  });
};

export const requireFiles =
  (fields?: string[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!fields) {
      const files = req.files as Express.Multer.File[] | undefined;
      const hasFiles = req.file || (Array.isArray(files) && files.length > 0);
      return hasFiles ? next() : next(badRequest("At least one image is required."));
    }

    const grouped = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
    for (const field of fields) {
      if (!grouped[field] || grouped[field].length === 0) {
        return next(badRequest(`At least one image is required for "${field}".`));
      }
    }
    next();
  };

export const profileImageUpload = createFileUpload({ maxFileSizeMb: 2, maxFiles: 1 });
export const productImageUpload = createFileUpload({ maxFileSizeMb: 5, maxFiles: 3 });
export const complaintImageUpload = createFileUpload({ maxFileSizeMb: 5, maxFiles: 6 });

export const complaintImageFields = [
  { name: "orderedProducts", maxCount: 3 },
  { name: "deliveredProducts", maxCount: 3 },
];

export const MAX_EVIDENCE_FILES = 5;
const MAX_EVIDENCE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export const disputeEvidenceUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_EVIDENCE_BYTES, files: MAX_EVIDENCE_FILES },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_TYPES.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(badRequest("Only JPG, PNG or WebP images are allowed."));
  },
});

const hasImageSignature = (buffer: Buffer): boolean => {
  const isJpeg =
    buffer.length > 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff;

  const isPng =
    buffer.length > 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    );

  const isWebp =
    buffer.length > 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";

  return isJpeg || isPng || isWebp;
};

export const MAX_RETURN_FILES = 6;
const MAX_RETURN_FILE_BYTES = 20 * 1024 * 1024;
const RETURN_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const RETURN_VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
const RETURN_ALLOWED_TYPES = new Set([...RETURN_IMAGE_TYPES, ...RETURN_VIDEO_TYPES]);

export const returnEvidenceUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_RETURN_FILE_BYTES, files: MAX_RETURN_FILES },
  fileFilter: (_req, file, cb) => {
    if (RETURN_ALLOWED_TYPES.has(file.mimetype)) {
      cb(null, true);
      return;
    }
    cb(badRequest("Only JPG, PNG or WebP images, or MP4, MOV or WebM videos are allowed."));
  },
});

export const returnShipFields = [
  { name: "receiptPhoto", maxCount: 2 },
  { name: "packingProof", maxCount: 4 },
];

const hasVideoSignature = (buffer: Buffer): boolean => {
  const isMp4OrMov = buffer.length > 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp";

  const isWebm =
    buffer.length > 4 &&
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3;

  return isMp4OrMov || isWebm;
};

export const verifyReturnEvidence = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const files: Express.Multer.File[] = Array.isArray(req.files)
    ? req.files
    : Object.values((req.files ?? {}) as Record<string, Express.Multer.File[]>).flat();

  const invalid = files.some((file) =>
    file.mimetype.startsWith("video/") ? !hasVideoSignature(file.buffer) : !hasImageSignature(file.buffer)
  );

  if (invalid) {
    next(badRequest("One or more files are not valid images (JPG, PNG, WebP) or videos (MP4, MOV, WebM)."));
    return;
  }

  next();
};

export const verifyEvidenceImages = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  const files = Array.isArray(req.files) ? req.files : [];

  if (files.some((file) => !hasImageSignature(file.buffer))) {
    next(badRequest("One or more files are not valid JPG, PNG or WebP images."));
    return;
  }

  next();
};