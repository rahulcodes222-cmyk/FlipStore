import mongoose from "mongoose";
import SupportTicketModel from "@/backend/models/SupportTicket";
import { VendorModel } from "@/backend/models";

function toDto(doc: any) {
  return {
    id: String(doc?._id || doc?.id || ""),
    ticketNumber: doc?.ticketNumber ? String(doc.ticketNumber) : undefined,
    userId: doc?.userId ? String(doc.userId?._id || doc.userId) : undefined,
    userRole: doc?.userRole ? String(doc.userRole) : undefined,
    sellerId: doc?.sellerId ? String(doc?.sellerId?._id || doc?.sellerId) : undefined,
    sellerName: String(doc?.sellerName || ""),
    sellerEmail: doc?.sellerEmail ? String(doc.sellerEmail) : undefined,
    storeName: doc?.storeName ? String(doc.storeName) : undefined,
    orderId: doc?.orderId ? String(doc.orderId) : undefined,
    orderNumber: doc?.orderNumber ? String(doc.orderNumber) : undefined,
    category: doc?.category ? String(doc.category) : undefined,
    subject: String(doc?.subject || ""),
    message: String(doc?.message || ""),
    status: String(doc?.status || "OPEN"),
    priority: String(doc?.priority || "MEDIUM"),
    createdAt: doc?.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
  };
}

function generateTicketNumber() {
  return `TKT${Date.now().toString().slice(-8)}${Math.floor(100 + Math.random() * 900)}`;
}

export async function createSellerSupportTicket(params: {
  sellerId: string;
  sellerName?: string;
  sellerEmail?: string;
  subject: string;
  message: string;
  priority?: "LOW" | "MEDIUM" | "HIGH";
}) {
  if (!mongoose.isValidObjectId(params.sellerId)) throw new Error("Invalid seller.");
  const subject = String(params.subject || "").trim();
  const message = String(params.message || "").trim();
  if (subject.length < 3) throw new Error("Subject must be at least 3 characters.");
  if (message.length < 10) throw new Error("Message must be at least 10 characters.");

  let storeName: string | undefined;
  try {
    const vendor: any = await VendorModel.findOne({ userId: params.sellerId }).select("businessName storeName").lean().exec();
    storeName = String(vendor?.businessName || vendor?.storeName || "").trim() || undefined;
  } catch {}

  const created = await SupportTicketModel.create({
    ticketNumber: generateTicketNumber(),
    userId: new mongoose.Types.ObjectId(params.sellerId),
    userRole: "vendor",
    sellerId: new mongoose.Types.ObjectId(params.sellerId),
    sellerName: String(params.sellerName || "Seller").trim() || "Seller",
    sellerEmail: params.sellerEmail ? String(params.sellerEmail).trim() : undefined,
    storeName,
    category: "VENDOR_SUPPORT",
    subject,
    message,
    priority: params.priority || "MEDIUM",
    status: "OPEN",
  } as any);

  return toDto(typeof (created as any)?.toObject === "function" ? (created as any).toObject() : created);
}

export async function createCustomerSupportTicket(params: {
  userId: string;
  userName?: string;
  userEmail?: string;
  orderId?: string;
  orderNumber?: string;
  subject: string;
  message: string;
  category?: string;
  priority?: "LOW" | "MEDIUM" | "HIGH";
}) {
  if (!mongoose.isValidObjectId(params.userId)) throw new Error("Invalid user.");
  const subject = String(params.subject || "").trim();
  const message = String(params.message || "").trim();
  if (subject.length < 3) throw new Error("Subject must be at least 3 characters.");
  if (message.length < 10) throw new Error("Message must be at least 10 characters.");

  const created = await SupportTicketModel.create({
    ticketNumber: generateTicketNumber(),
    userId: new mongoose.Types.ObjectId(params.userId),
    userRole: "customer",
    sellerName: String(params.userName || "Customer").trim() || "Customer",
    sellerEmail: params.userEmail ? String(params.userEmail).trim() : undefined,
    orderId: params.orderId ? String(params.orderId).trim() : undefined,
    orderNumber: params.orderNumber ? String(params.orderNumber).trim() : undefined,
    category: String(params.category || "ORDER_SUPPORT").trim() || "ORDER_SUPPORT",
    subject,
    message,
    priority: params.priority || "MEDIUM",
    status: "OPEN",
  } as any);

  return toDto(typeof (created as any)?.toObject === "function" ? (created as any).toObject() : created);
}

export async function listSellerSupportTickets(sellerId: string) {
  if (!mongoose.isValidObjectId(sellerId)) return [];
  const docs = await SupportTicketModel.find({
    $or: [{ sellerId }, { userId: sellerId, userRole: "vendor" }],
  }).sort({ createdAt: -1 }).limit(100).lean().exec();
  return docs.map(toDto);
}

export async function listCustomerSupportTickets(userId: string, orderId?: string) {
  if (!mongoose.isValidObjectId(userId)) return [];
  const filter: Record<string, any> = { userId, userRole: "customer" };
  if (orderId) {
    filter.$or = [{ orderId: String(orderId) }, { orderNumber: String(orderId) }];
  }
  const docs = await SupportTicketModel.find(filter).sort({ createdAt: -1 }).limit(100).lean().exec();
  return docs.map(toDto);
}

export async function listAdminSupportTickets(params?: { status?: string; search?: string }) {
  const filter: Record<string, any> = {};
  if (params?.status && ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].includes(String(params.status).toUpperCase())) {
    filter.status = String(params.status).toUpperCase();
  }
  const search = String(params?.search || "").trim();
  if (search) {
    const esc = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(esc, "i");
    filter.$or = [
      { subject: re }, { message: re }, { sellerName: re }, { sellerEmail: re },
      { storeName: re }, { ticketNumber: re }, { orderId: re }, { orderNumber: re }, { category: re },
    ];
  }
  const docs = await SupportTicketModel.find(filter).sort({ createdAt: -1 }).limit(300).lean().exec();
  return docs.map(toDto);
}

export async function updateAdminSupportTicketStatus(id: string, status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED") {
  if (!mongoose.isValidObjectId(id)) throw new Error("Invalid ticket id.");
  const doc = await SupportTicketModel.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean().exec();
  if (!doc) throw new Error("Ticket not found.");
  return toDto(doc);
}
