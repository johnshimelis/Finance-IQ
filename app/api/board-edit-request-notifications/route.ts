import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { z } from "zod";
import { createClient } from "@/utils/supabase/server";

// Validation schemas
const NotificationSchema = z.object({
  type: z.enum(["request_notification", "response_notification"]),
  board_id: z.string().uuid().optional(),
  request_id: z.string().uuid(),
  action: z.enum(["approve", "reject"]).optional(),
  requester_email: z.string().email(),
  requester_name: z.string().optional(),
  board_title: z.string(),
  request_message: z.string().optional(),
  response_message: z.string().optional(),
});

// Email templates
function requestNotificationHtml({
  boardTitle,
  requesterName,
  requesterEmail,
  requestMessage,
  approveUrl,
  rejectUrl,
}: {
  boardTitle: string;
  requesterName?: string;
  requesterEmail: string;
  requestMessage?: string;
  approveUrl: string;
  rejectUrl: string;
}) {
  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Edit Access Request - FinanceIQ</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; border: 1px solid #e5e7eb; border-top: none; }
          .btn { display: inline-block; padding: 12px 24px; margin: 10px 5px; text-decoration: none; border-radius: 6px; font-weight: 600; text-align: center; }
          .btn-approve { background: #10b981; color: white; }
          .btn-reject { background: #ef4444; color: white; }
          .btn:hover { opacity: 0.9; }
          .request-details { background: #f3f4f6; padding: 20px; border-radius: 6px; margin: 20px 0; }
          .requester-info { font-size: 16px; margin: 10px 0; }
          .board-title { font-size: 18px; font-weight: 600; color: #1f2937; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🔐 Edit Access Request</h1>
            <p>Someone is requesting edit access to your board</p>
          </div>
          
          <div class="content">
            <div class="request-details">
              <h2 class="board-title">${boardTitle}</h2>
              <div class="requester-info">
                <strong>Requester:</strong> ${
                  requesterName || "Unknown"
                } (${requesterEmail})
              </div>
              ${
                requestMessage
                  ? `<div class="requester-info"><strong>Message:</strong> ${requestMessage}</div>`
                  : ""
              }
            </div>
            
            <p>You can approve or reject this request by clicking one of the buttons below:</p>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${approveUrl}" class="btn btn-approve">✅ Approve Request</a>
              <a href="${rejectUrl}" class="btn btn-reject">❌ Reject Request</a>
            </div>
            
            <p style="font-size: 14px; color: #6b7280;">
              You can also manage this request from your dashboard. This request will expire in 30 days if not responded to.
            </p>
          </div>
          
          <div class="footer">
            <p style="margin: 0; color: #6b7280; font-size: 14px;">
              This email was sent from FinanceIQ. If you didn't expect this email, you can safely ignore it.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;
}

function responseNotificationHtml({
  action,
  boardTitle,
  responseMessage,
  boardUrl,
}: {
  action: "approve" | "reject";
  boardTitle: string;
  responseMessage?: string;
  boardUrl: string;
}) {
  const isApproved = action === "approve";
  const title = isApproved
    ? "✅ Edit Access Approved"
    : "❌ Edit Access Rejected";
  const message = isApproved
    ? "Your edit access request has been approved! You can now edit the board."
    : "Your edit access request has been rejected. You can still view the board but will not have edit access.";

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title} - FinanceIQ</title>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 8px 8px 0 0; }
          .content { background: white; padding: 30px; border: 1px solid #e5e7eb; border-top: none; }
          .footer { background: #f9fafb; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; border: 1px solid #e5e7eb; border-top: none; }
          .btn { display: inline-block; padding: 12px 24px; margin: 10px 5px; text-decoration: none; border-radius: 6px; font-weight: 600; text-align: center; background: #667eea; color: white; }
          .btn:hover { opacity: 0.9; }
          .board-title { font-size: 18px; font-weight: 600; color: #1f2937; margin: 20px 0; }
          .response-message { background: #f3f4f6; padding: 20px; border-radius: 6px; margin: 20px 0; font-style: italic; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>${title}</h1>
            <p>Your edit access request has been ${
              action === "approve" ? "approved" : "rejected"
            }</p>
          </div>
          
          <div class="content">
            <div class="board-title">${boardTitle}</div>
            
            <p>${message}</p>
            
            ${
              responseMessage
                ? `<div class="response-message">"${responseMessage}"</div>`
                : ""
            }
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${boardUrl}" class="btn">${
    isApproved ? "Edit Board" : "View Board"
  }</a>
            </div>
          </div>
          
          <div class="footer">
            <p style="margin: 0; color: #6b7280; font-size: 14px;">
              This email was sent from FinanceIQ. If you have any questions, please contact support.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;
}

// POST: Send notification emails
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("Notification API received request:", body);
    const validatedData = NotificationSchema.parse(body);
    console.log("Notification API validated data:", validatedData);

    // Create email transporter using the same setup as board-invites
    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 587,
      secure: false,
      auth: {
        user: "fitsumabyu914@gmail.com",
        pass: "fphe fdli kxnk noni", // App password - same as working contact form
      },
      connectionTimeout: 30000,
      greetingTimeout: 30000,
      socketTimeout: 30000,
      tls: {
        rejectUnauthorized: false,
      },
      debug: true,
      logger: true,
    });

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    if (validatedData.type === "request_notification") {
      // Get board owner's email from the saved_boards table
      const supabase = await createClient();
      const { data: board, error: boardError } = await supabase
        .from("saved_boards")
        .select("user_id, owner_email")
        .eq("id", validatedData.board_id)
        .single();

      if (boardError || !board) {
        console.error("Error fetching board:", boardError);
        return NextResponse.json({ error: "Board not found" }, { status: 404 });
      }

      // Use the stored owner email
      const ownerEmail = board.owner_email;

      if (!ownerEmail) {
        console.error("Board owner email not found in saved_boards table");
        return NextResponse.json(
          { error: "Board owner email not available" },
          { status: 500 }
        );
      }

      console.log("Sending email to board owner:", ownerEmail);

      // Send notification to board owner
      const approveUrl = `${baseUrl}/api/board-edit-requests/approve?token=${validatedData.request_id}`;
      const rejectUrl = `${baseUrl}/api/board-edit-requests/reject?token=${validatedData.request_id}`;

      const html = requestNotificationHtml({
        boardTitle: validatedData.board_title,
        requesterName: validatedData.requester_name,
        requesterEmail: validatedData.requester_email,
        requestMessage: validatedData.request_message,
        approveUrl,
        rejectUrl,
      });

      console.log(
        "Email subject:",
        `Edit Access Request for "${validatedData.board_title}"`
      );

      const emailResult = await transporter.sendMail({
        from: '"FinanceIQ" <fitsumabyu914@gmail.com>',
        to: ownerEmail,
        subject: `Edit Access Request for "${validatedData.board_title}"`,
        html,
      });

      console.log("Email sent successfully:", emailResult.messageId);
    } else if (validatedData.type === "response_notification") {
      // Send response to requester
      const boardUrl = `${baseUrl}/dashboard/board/${validatedData.board_id}`;

      const html = responseNotificationHtml({
        action: validatedData.action!,
        boardTitle: validatedData.board_title,
        responseMessage: validatedData.response_message,
        boardUrl,
      });

      await transporter.sendMail({
        from: '"FinanceIQ" <fitsumabyu914@gmail.com>',
        to: validatedData.requester_email,
        subject: `Edit Access Request ${
          validatedData.action === "approve" ? "Approved" : "Rejected"
        } - "${validatedData.board_title}"`,
        html,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(
      "Error in POST /api/board-edit-request-notifications:",
      error
    );

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid notification data",
          details: error.errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Failed to send notification" },
      { status: 500 }
    );
  }
}
