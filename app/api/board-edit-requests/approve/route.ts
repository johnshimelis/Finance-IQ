import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { createHash, randomBytes } from "crypto";

// GET: Approve request via email link
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json({ error: "Token is required" }, { status: 400 });
    }

    const supabase = await createClient();

    // Find the request by token (we'll need to add a token field to the table)
    // For now, we'll use a simple approach with request ID
    const requestId = token; // In a real implementation, you'd decode the token

    const { data: editRequest, error: requestError } = await supabase
      .from("board_edit_requests")
      .select(
        `
        id,
        board_id,
        requester_user_id,
        requester_email,
        requester_name,
        status,
         board:board_id (id, user_id, board_name)
      `
      )
      .eq("id", requestId)
      .single();

    if (requestError || !editRequest) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    // Check if request is still pending
    if (editRequest.status !== "pending") {
      return NextResponse.json(
        {
          error: "Request is no longer pending",
          status: editRequest.status,
        },
        { status: 400 }
      );
    }

    // Check if request has expired
    const now = new Date();
    const expiresAt = new Date(editRequest.expires_at);
    if (now > expiresAt) {
      // Update status to expired
      await supabase
        .from("board_edit_requests")
        .update({ status: "expired" })
        .eq("id", requestId);

      return NextResponse.json(
        {
          error: "Request has expired",
        },
        { status: 400 }
      );
    }

    const nowISO = now.toISOString();

    // Update the request status to approved
    const { data: updatedRequest, error: updateError } = await supabase
      .from("board_edit_requests")
      .update({
        status: "approved",
        responded_at: nowISO,
        response_message: "Approved via email link",
      })
      .eq("id", requestId)
      .select()
      .single();

    if (updateError) {
      console.error("Error updating request:", updateError);
      return NextResponse.json(
        { error: "Failed to update request" },
        { status: 500 }
      );
    }

    // Grant edit access
    const { error: shareError } = await supabase.from("board_shares").upsert({
      board_id: editRequest.board_id,
      shared_by_user_id: editRequest.board.user_id,
      shared_with_user_id: editRequest.requester_user_id,
      shared_with_email: editRequest.requester_email,
      can_view: true,
      can_edit: true,
      can_duplicate: true,
    });

    if (shareError) {
      console.error("Error granting edit access:", shareError);
      return NextResponse.json(
        { error: "Failed to grant edit access" },
        { status: 500 }
      );
    }

    // Send confirmation email to requester
    try {
      await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL}/api/board-edit-request-notifications`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "response_notification",
            request_id: requestId,
            action: "approve",
            requester_email: editRequest.requester_email,
            requester_name: editRequest.requester_name,
            board_title: editRequest.board.board_name,
            response_message: "Your edit access request has been approved!",
          }),
        }
      );
    } catch (emailError) {
      console.warn("Failed to send confirmation email:", emailError);
      // Don't fail the approval if email fails
    }

    // Return success page HTML
    const successHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Request Approved - FinanceIQ</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            .success { color: #10b981; }
            .container { max-width: 500px; margin: 0 auto; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1 class="success">✅ Request Approved!</h1>
             <p>You have been granted edit access to <strong>${editRequest.board.board_name}</strong>.</p>
            <p>You can now edit the board in your dashboard.</p>
            <p><a href="${process.env.NEXT_PUBLIC_APP_URL}/dashboard/board/${editRequest.board_id}">Open Board</a></p>
          </div>
        </body>
      </html>
    `;

    return new NextResponse(successHtml, {
      status: 200,
      headers: { "Content-Type": "text/html" },
    });
  } catch (error) {
    console.error("Error in GET /api/board-edit-requests/approve:", error);

    const errorHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Error - FinanceIQ</title>
          <style>
            body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
            .error { color: #ef4444; }
            .container { max-width: 500px; margin: 0 auto; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1 class="error">❌ Error</h1>
            <p>There was an error processing your request.</p>
            <p>Please try again or contact support.</p>
          </div>
        </body>
      </html>
    `;

    return new NextResponse(errorHtml, {
      status: 500,
      headers: { "Content-Type": "text/html" },
    });
  }
}
