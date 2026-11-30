import mongoose, { Schema, Model, Document } from "mongoose";

export interface ISupportTicketDocument extends Document {
  ticketNumber?: string;
  userId?: mongoose.Types.ObjectId;
  userRole?: "customer" | "vendor";
  sellerId?: mongoose.Types.ObjectId;
  sellerName: string;
  sellerEmail?: string;
  storeName?: string;
  orderId?: string;
  orderNumber?: string;
  subject: string;
  message: string;
  category?: string;
  status: "OPEN" | "IN_PROGRESS" | "RESOLVED" | "CLOSED";
  priority: "LOW" | "MEDIUM" | "HIGH";
  createdAt: Date;
  updatedAt: Date;
}

const supportTicketSchema = new Schema<ISupportTicketDocument>(
  {
    ticketNumber: { type: String, trim: true, index: true },
    userId: { type: Schema.Types.ObjectId as any, ref: "User", index: true },
    userRole: { type: String, enum: ["customer", "vendor"], default: "vendor", index: true },
    sellerId: { type: Schema.Types.ObjectId as any, ref: "User", index: true },
    sellerName: { type: String, required: true, trim: true },
    sellerEmail: { type: String, trim: true },
    storeName: { type: String, trim: true },
    orderId: { type: String, trim: true, index: true },
    orderNumber: { type: String, trim: true, index: true },
    category: { type: String, trim: true, default: "GENERAL" },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    message: { type: String, required: true, trim: true, maxlength: 5000 },
    status: {
      type: String,
      enum: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"],
      default: "OPEN",
      index: true,
    },
    priority: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH"],
      default: "MEDIUM",
      index: true,
    },
  },
  { timestamps: true, toJSON: { virtuals: true } }
);

supportTicketSchema.index({ createdAt: -1 });
supportTicketSchema.index({ sellerId: 1, createdAt: -1 });
supportTicketSchema.index({ userId: 1, createdAt: -1 });

const SupportTicketModel: Model<ISupportTicketDocument> =
  (mongoose.models.SupportTicket as Model<ISupportTicketDocument> | undefined) ||
  mongoose.model<ISupportTicketDocument>("SupportTicket", supportTicketSchema);

export default SupportTicketModel;
export { SupportTicketModel };
