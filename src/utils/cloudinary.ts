import { v2 as cloudinary, type UploadApiResponse } from "cloudinary";
import logger from "./logger";
import appSettings from "../config/environment";

export type CloudinaryResourceType = "image" | "video";

export type UploadedImage = {
  url: string;
  public_id: string;
  resource_type?: CloudinaryResourceType;
};

cloudinary.config({
  cloud_name: appSettings.cloudinary.cloudName,
  api_key: appSettings.cloudinary.apiKey,
  api_secret: appSettings.cloudinary.apiSecret,
});

const assertCloudinaryConfig = (): void => {
  if (
    !appSettings.cloudinary.cloudName ||
    !appSettings.cloudinary.apiKey ||
    !appSettings.cloudinary.apiSecret
  ) {
    logger.error("Cloudinary is not configured.");
    throw new Error("Image upload service is not configured.");
  }
};

export const uploadImageToCloudinary = (
  buffer: Buffer,
  folder: string = appSettings.cloudinary.profileFolder,
  resourceType: CloudinaryResourceType = "image"
): Promise<UploadedImage> => {
  assertCloudinaryConfig();

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result?: UploadApiResponse) => {
        if (error || !result) {
          logger.error("Cloudinary upload failed.", error);
          return reject(error ?? new Error("Cloudinary upload failed."));
        }
        resolve({ url: result.secure_url, public_id: result.public_id, resource_type: resourceType });
      }
    );
    stream.end(buffer);
  });
};

export const deleteImageFromCloudinary = async (
  publicId: string,
  resourceType: CloudinaryResourceType = "image"
): Promise<void> => {
  assertCloudinaryConfig();

  const result = await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });

  if (!["ok", "not found"].includes(result.result)) {
    logger.error("Cloudinary asset delete failed.", { result: result.result, publicId, resourceType });
    throw new Error(`Cloudinary asset deletion failed: ${result.result}`);
  }
};

export const uploadImagesToCloudinary = async (
  files: Express.Multer.File[],
  folder: string
): Promise<UploadedImage[]> => {
  const uploaded: UploadedImage[] = [];

  try {
    for (const file of files) {
      const resourceType: CloudinaryResourceType = file.mimetype.startsWith("video/") ? "video" : "image";
      uploaded.push(await uploadImageToCloudinary(file.buffer, folder, resourceType));
    }
    return uploaded;
  } catch (error) {
    await Promise.allSettled(
      uploaded.map((img) => deleteImageFromCloudinary(img.public_id, img.resource_type ?? "image"))
    );
    throw error;
  }
};
