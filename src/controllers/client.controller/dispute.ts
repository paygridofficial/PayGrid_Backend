import { type Request, type Response, type NextFunction } from "express";
import logger from "../../utils/logger";
import { getParamString } from "../../helper/params";
import validate from "../../middlewares/validation";
import { disputeService } from "../../services/client.service/dispute";
import {
  createDisputeSchema,
  listDisputesQuerySchema,
  lookupDisputeSchema,
  notReceivedSchema,
  receiveReturnSchema,
  replyDisputeSchema,
  requireReturnSchema,
  resolveDisputeSchema,
  shipReturnSchema,
} from "../../schema/client.schema/dispute";
import { buildPagination } from "../../helper/pagination";
import { deleteImageFromCloudinary, UploadedImage, uploadImagesToCloudinary } from "../../utils/cloudinary";

const BUYER_FOLDER = "paygrid/disputes/buyer";
const VENDOR_FOLDER = "paygrid/disputes/vendor";
const RETURN_BUYER_FOLDER = "paygrid/returns/buyer";
const RETURN_VENDOR_FOLDER = "paygrid/returns/vendor";

const uploadEvidence = async (files: Express.Multer.File[], folder: string): Promise<UploadedImage[]> =>
  files.length > 0 ? uploadImagesToCloudinary(files, folder) : [];

const removeEvidence = async (images: UploadedImage[]): Promise<void> => {
  await Promise.allSettled(
    images.map((image) => deleteImageFromCloudinary(image.public_id, image.resource_type ?? "image"))
  );
};

export const createDisputeHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];

    const fields = validate(req.body, createDisputeSchema);

    let evidence: UploadedImage[] = [];
    try {
      evidence = await uploadEvidence(files, BUYER_FOLDER);

      const { dispute, created } = await disputeService.create({ ...fields, evidence });

      if (!created) {
        await removeEvidence(evidence);
        return res.status(200).json({
          status: true,
          message: "A dispute is already open for this order.",
          data: dispute,
        });
      }

      return res.status(201).json({
        status: true,
        message: "Dispute raised successfully. We have emailed you and the vendor.",
        data: dispute,
      });
    } catch (error) {
      await removeEvidence(evidence);
      throw error;
    }
  } catch (error) {
    logger.error("Error occurred while raising dispute:", error);
    next(error);
  }
};

export const getAllDisputesHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = validate(req.query, listDisputesQuerySchema);
    const offset = (query.page - 1) * query.limit;

    const { items, total } = await disputeService.getAll(req.user!._id.toString(), {
      status: query.status,
      sortBy: query.sortBy,
      order: query.order,
      offset,
      limit: query.limit,
    });

    return res.status(200).json({
      status: true,
      data: items,
      meta: buildPagination({ page: query.page, limit: query.limit, offset }, total),
    });
  } catch (error) {
    logger.error("Error occurred while fetching disputes:", error);
    next(error);
  }
};

export const getOneDisputeHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getParamString(req.params.id, "id");
    const dispute = await disputeService.getOne(id, req.user!._id.toString());

    return res.status(200).json({ status: true, data: dispute });
  } catch (error) {
    logger.error("Error occurred while fetching dispute:", error);
    next(error);
  }
};

export const replyDisputeHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getParamString(req.params.id, "id");
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const fields = validate(req.body, replyDisputeSchema);

    let evidence: UploadedImage[] = [];
    try {
      evidence = await uploadEvidence(files, VENDOR_FOLDER);

      const dispute = await disputeService.reply(id, req.user!._id.toString(), {
        message: fields.message,
        evidence,
      });

      return res.status(200).json({
        status: true,
        message: "Your reply has been sent. PayGrid will now review the dispute.",
        data: dispute,
      });
    } catch (error) {
      await removeEvidence(evidence);
      throw error;
    }
  } catch (error) {
    logger.error("Error occurred while replying to dispute:", error);
    next(error);
  }
};

export const getAllDisputesAdminHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const query = validate(req.query, listDisputesQuerySchema);
    const offset = (query.page - 1) * query.limit;

    const { items, total } = await disputeService.getAll(null, {
      status: query.status,
      sortBy: query.sortBy,
      order: query.order,
      offset,
      limit: query.limit,
    });

    return res.status(200).json({
      status: true,
      data: items,
      meta: buildPagination({ page: query.page, limit: query.limit, offset }, total),
    });
  } catch (error) {
    logger.error("Error occurred while fetching disputes (admin):", error);
    next(error);
  }
};

export const getOneDisputeAdminHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getParamString(req.params.id, "id");
    const dispute = await disputeService.getOneForAdmin(id);

    return res.status(200).json({ status: true, data: dispute });
  } catch (error) {
    logger.error("Error occurred while fetching dispute (admin):", error);
    next(error);
  }
};

export const resolveDisputeHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const validateRequestData = validate(requestBody, resolveDisputeSchema);

    const id = getParamString(req.params.id, "id");
    const dispute = await disputeService.resolve(id, validateRequestData);

    return res.status(200).json({
      status: true,
      message: "Dispute resolved. The buyer and the vendor have been emailed. Money movement is simulated.",
      data: dispute,
    });
  } catch (error) {
    logger.error("Error occurred while resolving dispute:", error);
    next(error);
  }
};

export const lookupDisputeHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const fields = validate(req.body, lookupDisputeSchema);
    const dispute = await disputeService.lookup(fields);

    return res.status(200).json({ status: true, data: dispute });
  } catch (error) {
    logger.error("Error occurred while looking up dispute:", error);
    next(error);
  }
};

export const requireReturnHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const requestBody = req.body;
    if (!requestBody || Object.keys(requestBody).length === 0) throw new Error("Request body is empty");
    const fields = validate(requestBody, requireReturnSchema);

    const id = getParamString(req.params.id, "id");
    const dispute = await disputeService.requireReturn(id, fields);

    return res.status(200).json({
      status: true,
      message: "Return requested. The buyer can now send the item back. No money has moved.",
      data: dispute,
    });
  } catch (error) {
    logger.error("Error occurred while requesting a return:", error);
    next(error);
  }
};

export const shipReturnHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const grouped = (req.files ?? {}) as Record<string, Express.Multer.File[]>;
    const fields = validate(req.body, shipReturnSchema);

    let receiptPhoto: UploadedImage[] = [];
    let packingProof: UploadedImage[] = [];
    try {
      receiptPhoto = await uploadEvidence(grouped.receiptPhoto ?? [], RETURN_BUYER_FOLDER);
      packingProof = await uploadEvidence(grouped.packingProof ?? [], RETURN_BUYER_FOLDER);

      const dispute = await disputeService.shipReturn({ ...fields, receiptPhoto, packingProof });

      return res.status(200).json({
        status: true,
        message: "Return details saved. Give the return code to the courier so it reaches the vendor with the item.",
        data: dispute,
      });
    } catch (error) {
      await removeEvidence([...receiptPhoto, ...packingProof]);
      throw error;
    }
  } catch (error) {
    logger.error("Error occurred while submitting a return:", error);
    next(error);
  }
};

export const receiveReturnHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getParamString(req.params.id, "id");
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const fields = validate(req.body, receiveReturnSchema);

    let evidence: UploadedImage[] = [];
    try {
      evidence = await uploadEvidence(files, RETURN_VENDOR_FOLDER);

      const dispute = await disputeService.receiveReturn(id, req.user!._id.toString(), {
        code: fields.code,
        condition: fields.condition,
        message: fields.message,
        evidence,
      });

      return res.status(200).json({
        status: true,
        message:
          fields.condition === "as_expected"
            ? "Return confirmed. PayGrid will now review and decide the refund."
            : "Your report has been sent. PayGrid will review it with the photos.",
        data: dispute,
      });
    } catch (error) {
      await removeEvidence(evidence);
      throw error;
    }
  } catch (error) {
    logger.error("Error occurred while confirming a return:", error);
    next(error);
  }
};

export const notReceivedHandler = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = getParamString(req.params.id, "id");
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const fields = validate(req.body, notReceivedSchema);

    let evidence: UploadedImage[] = [];
    try {
      evidence = await uploadEvidence(files, RETURN_VENDOR_FOLDER);

      const dispute = await disputeService.reportNotReceived(id, req.user!._id.toString(), {
        message: fields.message,
        evidence,
      });

      return res.status(200).json({
        status: true,
        message: "Your report has been sent. The buyer's refund stays on hold while PayGrid investigates.",
        data: dispute,
      });
    } catch (error) {
      await removeEvidence(evidence);
      throw error;
    }
  } catch (error) {
    logger.error("Error occurred while reporting a return as not received:", error);
    next(error);
  }
};