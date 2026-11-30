import { NextRequest, NextResponse } from "next/server";
import { withDatabase } from "@/backend/middleware/connectDb";
import { withAuth, type AuthenticatedRequest } from "@/backend/middleware/auth";
import { createErrorResponse, createSuccessResponse } from "@/backend/utils/response";
import { HTTP_STATUS } from "@/backend/constants";
import { createCustomerSupportTicket, listCustomerSupportTickets } from "@/backend/services/supportTicketService";
import { OrderModel } from "@/backend/models";
import mongoose from "mongoose";

function isAdmin(role?: string) {
  return role === "admin" || role === "super_admin";
}

async function findOwnedOrder(orderId: string, userId: string, role?: string) {
  const id = String(orderId || "").trim();
  if (!id) return null;
  const or: any[] = [{ orderNumber: id }];
  if (mongoose.isValidObjectId(id)) or.push({ _id: id });
  const query: any = { $or: or };
  if (!isAdmin(role)) query.customerId = userId;
  return OrderModel.findOne(query).select("_id orderNumber customerId").lean().exec();
}

export async function GET(req: NextRequest): Promise<NextResponse> {
  return withDatabase(withAuth(async (authReq: AuthenticatedRequest) => {
    try {
      const url = new URL(req.url);
      const orderId = String(url.searchParams.get("orderId") || "").trim();
      if (orderId) {
        const order = await findOwnedOrder(orderId, authReq.user!.id, authReq.user!.role);
        if (!order) {
          return NextResponse.json(createErrorResponse("Order not found.", { statusCode: HTTP_STATUS.NOT_FOUND, code: "SUPPORT_ORDER_NOT_FOUND" }), { status: HTTP_STATUS.NOT_FOUND });
        }
      }
      const tickets = await listCustomerSupportTickets(authReq.user!.id, orderId || undefined);
      return NextResponse.json(createSuccessResponse({ tickets }, { message: "Support tickets fetched." }), { status: HTTP_STATUS.OK });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to fetch support tickets.";
      return NextResponse.json(createErrorResponse(message, { statusCode: HTTP_STATUS.INTERNAL_SERVER_ERROR, code: "SUPPORT_FETCH_FAILED" }), { status: HTTP_STATUS.INTERNAL_SERVER_ERROR });
    }
  }))(req) as Promise<NextResponse>;
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  return withDatabase(withAuth(async (authReq: AuthenticatedRequest) => {
    try {
      const body = await req.json().catch(() => ({}));
      const orderIdInput = String(body?.orderId || "").trim();
      let order: any = null;
      if (orderIdInput) {
        order = await findOwnedOrder(orderIdInput, authReq.user!.id, authReq.user!.role);
        if (!order) {
          return NextResponse.json(createErrorResponse("Order not found.", { statusCode: HTTP_STATUS.NOT_FOUND, code: "SUPPORT_ORDER_NOT_FOUND" }), { status: HTTP_STATUS.NOT_FOUND });
        }
      }

      const priorityRaw = String(body?.priority || "MEDIUM").toUpperCase();
      const priority = (["LOW", "MEDIUM", "HIGH"].includes(priorityRaw) ? priorityRaw : "MEDIUM") as "LOW" | "MEDIUM" | "HIGH";
      const category = String(body?.category || (order ? "ORDER_SUPPORT" : "GENERAL")).trim().slice(0, 80) || "GENERAL";
      const subject = String(body?.subject || "").trim();
      const message = String(body?.message || "").trim();

      const ticket = await createCustomerSupportTicket({
        userId: authReq.user!.id,
        userName: (authReq.user as any)?.name || "Customer",
        userEmail: authReq.user?.email,
        orderId: order ? String(order._id) : undefined,
        orderNumber: order ? String(order.orderNumber || "") : undefined,
        category,
        subject,
        message,
        priority,
      });
      return NextResponse.json(createSuccessResponse({ ticket }, { message: "Support ticket submitted." }), { status: HTTP_STATUS.CREATED });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to submit support ticket.";
      const isValidation = /subject|message|invalid/i.test(message);
      return NextResponse.json(
        createErrorResponse(message, { statusCode: isValidation ? HTTP_STATUS.BAD_REQUEST : HTTP_STATUS.INTERNAL_SERVER_ERROR, code: isValidation ? "SUPPORT_VALIDATION_FAILED" : "SUPPORT_CREATE_FAILED" }),
        { status: isValidation ? HTTP_STATUS.BAD_REQUEST : HTTP_STATUS.INTERNAL_SERVER_ERROR }
      );
    }
  }))(req) as Promise<NextResponse>;
}
