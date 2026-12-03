"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.businessRepository = void 0;
const auth_1 = __importDefault(require("../../models/auth.model/auth"));
class BusinessRepository {
    async findById(id) {
        const business = await auth_1.default.findById(id).exec();
        return business ?? null;
    }
    async find() {
        return auth_1.default.find().lean().exec();
    }
    async findEmail(email) {
        const business = await auth_1.default.findOne({ email: email.toLowerCase() }).exec();
        return business ?? null;
    }
    async findEmailOrPhone(email, phone) {
        const [Email, Phone] = await Promise.all([
            await auth_1.default.findOne({ email: email.toLowerCase() }).exec(),
            await auth_1.default.findOne({ phone_number: phone }).exec(),
        ]);
        const business = Email || Phone;
        return business ?? null;
    }
    async create(payload) {
        const data = await auth_1.default.create(payload);
        return data;
    }
    async update(id, data) {
        return auth_1.default.findByIdAndUpdate(id, { $set: data }, { new: true });
    }
}
exports.businessRepository = new BusinessRepository();
