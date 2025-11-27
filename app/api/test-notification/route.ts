import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    console.log("Test notification request:", body);

    // Test the notification API
    const origin = new URL(request.url).origin
    const response = await fetch(
      `${origin}/api/board-edit-request-notifications`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "request_notification",
          board_id: body.board_id,
          request_id: body.request_id || "test-request-id",
          requester_email: body.requester_email || "test@example.com",
          requester_name: body.requester_name || "Test User",
          board_title: body.board_title || "Test Board",
          request_message: body.request_message || "Test message",
        }),
      }
    );

    const result = await response.text();
    console.log("Notification API response:", response.status, result);

    return NextResponse.json({
      success: true,
      notificationResponse: {
        status: response.status,
        body: result,
      },
    });
  } catch (error) {
    console.error("Test notification error:", error);
    return NextResponse.json(
      { error: "Test failed", details: error },
      { status: 500 }
    );
  }
}
