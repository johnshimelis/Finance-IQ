import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { z } from "zod";

// Validation schemas
const CreateRequestSchema = z.object({
  board_id: z.string().uuid(),
  requester_email: z.string().email(),
  requester_name: z.string().optional(),
  request_message: z.string().optional(),
});

const UpdateRequestSchema = z.object({
  request_id: z.string().uuid(),
  action: z.enum(["approve", "reject"]),
});

// POST: Create edit access request
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    console.log("Board edit request auth check:", {
      user: user?.id,
      authError,
    });

    if (authError || !user) {
      console.error("Board edit request authentication failed:", authError);
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    console.log("Request body:", body);

    let validatedData;
    try {
      validatedData = CreateRequestSchema.parse(body);
      console.log("Validated data:", validatedData);
    } catch (validationError) {
      console.error("Validation error:", validationError);
      return NextResponse.json(
        {
          error: "Invalid request data",
          details:
            validationError instanceof z.ZodError
              ? validationError.errors
              : validationError,
        },
        { status: 400 }
      );
    }

    // Get board details
    const { data: board, error: boardError } = await supabase
      .from("saved_boards")
      .select("id, user_id, board_name, is_public")
      .eq("id", validatedData.board_id)
      .single();

    console.log("Board details:", {
      board,
      boardError,
      boardId: validatedData.board_id,
    });

    if (boardError || !board) {
      console.error("Board not found:", boardError);
      return NextResponse.json({ error: "Board not found" }, { status: 404 });
    }

    // Check if user has access to request edit permissions
    // First check if user is the board owner
    const isOwner = board.user_id === user.id;
    const isPublic = board.is_public;

    console.log("Access check:", {
      isOwner,
      isPublic,
      boardOwnerId: board.user_id,
      userId: user.id,
    });

    let hasAccess = isOwner; // Owners always have access
    let canEdit = isOwner;

    if (!isOwner) {
      if (isPublic) {
        // Public boards allow anyone to request edit access
        hasAccess = true;
        canEdit = false; // They don't have edit access yet, that's why they're requesting
        console.log("Public board - allowing edit request");
      } else {
        // Private boards require view access through board_shares
        const { data: share, error: shareError } = await supabase
          .from("board_shares")
          .select("can_view, can_edit")
          .eq("board_id", validatedData.board_id)
          .eq("shared_with_user_id", user.id)
          .single();

        console.log("Share check:", { share, shareError });

        if (shareError || !share?.can_view) {
          console.error("No view access through board_shares:", {
            shareError,
            share,
            boardId: validatedData.board_id,
            userId: user.id,
          });
          return NextResponse.json(
            { error: "You don't have access to this board" },
            { status: 403 }
          );
        }

        hasAccess = share.can_view;
        canEdit = share.can_edit;
      }
    }

    console.log("Final access:", { hasAccess, canEdit });

    if (!hasAccess) {
      console.error("Access denied - no access:", {
        isOwner,
        isPublic,
        hasAccess,
        canEdit,
        boardOwnerId: board.user_id,
        userId: user.id,
      });
      return NextResponse.json(
        { error: "You don't have access to this board" },
        { status: 403 }
      );
    }

    // Check if user already has edit access
    if (canEdit) {
      console.log("User already has edit access");
      return NextResponse.json(
        { error: "You already have edit access to this board" },
        { status: 400 }
      );
    }

    // Check for existing pending request
    const { data: existingRequest, error: existingError } = await supabase
      .from("board_edit_requests")
      .select("id, status")
      .eq("board_id", validatedData.board_id)
      .eq("requester_user_id", user.id)
      .in("status", ["pending", "approved"])
      .single();

    if (existingRequest && !existingError) {
      return NextResponse.json(
        {
          error:
            "You already have a pending or approved request for this board",
          request_id: existingRequest.id,
          status: existingRequest.status,
        },
        { status: 400 }
      );
    }

    // Create the request
    const { data: newRequest, error: createError } = await supabase
      .from("board_edit_requests")
      .insert({
        board_id: validatedData.board_id,
        requester_user_id: user.id,
        requester_email: validatedData.requester_email,
        requester_name: validatedData.requester_name,
        request_message: validatedData.request_message,
        status: "pending",
      })
      .select()
      .single();

    if (createError) {
      console.error("Error creating edit request:", createError);
      return NextResponse.json(
        { error: "Failed to create request" },
        { status: 500 }
      );
    }

    console.log("=== ABOUT TO CREATE IN-APP NOTIFICATION ===");
    console.log("Request created successfully:", newRequest.id);

    // Create in-app notification for board owner
    try {
      console.log(
        "Creating in-app notification for board owner:",
        board.user_id
      );

      const baseUrl =
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      console.log("Using base URL for notification:", baseUrl);

      const notificationPayload = {
        user_id: board.user_id,
        type: "info",
        title: "Edit Access Request",
        message: `${
          validatedData.requester_name || validatedData.requester_email
        } requested edit access to "${board.board_name}"`,
        category: "board_access",
        source: "board_edit_request",
        action_url: `${baseUrl}/dashboard/board/${validatedData.board_id}`,
        action_label: "View Request",
        metadata: {
          board_id: validatedData.board_id,
          request_id: newRequest.id,
          requester_email: validatedData.requester_email,
          requester_name: validatedData.requester_name,
          board_title: board.board_name,
        },
      };

      console.log("Notification payload:", notificationPayload);

      const notificationResponse = await fetch(
        `${baseUrl}/api/user-notifications`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-system-call": "true",
          },
          body: JSON.stringify(notificationPayload),
        }
      );

      console.log("Notification response status:", notificationResponse.status);
      const notificationResult = await notificationResponse.text();
      console.log("Notification response body:", notificationResult);

      if (!notificationResponse.ok) {
        const errorText = await notificationResponse.text();
        console.error(
          "In-app notification API error:",
          notificationResponse.status,
          errorText
        );
      } else {
        console.log("In-app notification created successfully");
      }
    } catch (notificationError) {
      console.error("Failed to create in-app notification:", notificationError);
      // Don't fail the request if notification creation fails
    }

    // Send notification email to board owner
    try {
      console.log("Sending notification email for request:", newRequest.id);
      const baseUrl =
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const notificationResponse = await fetch(
        `${baseUrl}/api/board-edit-request-notifications`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: "request_notification",
            board_id: validatedData.board_id,
            request_id: newRequest.id,
            requester_email: validatedData.requester_email,
            requester_name: validatedData.requester_name,
            board_title: board.board_name,
            request_message: validatedData.request_message,
          }),
        }
      );

      if (!notificationResponse.ok) {
        const errorText = await notificationResponse.text();
        console.error(
          "Notification API error:",
          notificationResponse.status,
          errorText
        );
      } else {
        console.log("Notification email sent successfully");
      }
    } catch (emailError) {
      console.error("Failed to send notification email:", emailError);
      // Don't fail the request if email fails
    }

    return NextResponse.json({
      success: true,
      request: newRequest,
    });
  } catch (error) {
    console.error("Error in POST /api/board-edit-requests:", error);
    console.error(
      "Error stack:",
      error instanceof Error ? error.stack : "No stack trace"
    );

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid request data",
          details: error.errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}

// GET: Fetch edit requests for a board
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const boardId = searchParams.get("board_id");

    if (!boardId) {
      return NextResponse.json(
        { error: "board_id parameter is required" },
        { status: 400 }
      );
    }

    // Get board details
    const { data: board, error: boardError } = await supabase
      .from("saved_boards")
      .select("id, user_id, board_name")
      .eq("id", boardId)
      .single();

    if (boardError || !board) {
      return NextResponse.json({ error: "Board not found" }, { status: 404 });
    }

    // Check if user is the board owner
    if (board.user_id !== user.id) {
      return NextResponse.json(
        { error: "Only the board owner can view edit requests" },
        { status: 403 }
      );
    }

    // Fetch edit requests
    const { data: requests, error: requestsError } = await supabase
      .from("board_edit_requests")
      .select("*")
      .eq("board_id", boardId)
      .order("requested_at", { ascending: false });

    if (requestsError) {
      console.error("Error fetching edit requests:", requestsError);
      return NextResponse.json(
        { error: "Failed to fetch requests" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      requests: requests || [],
    });
  } catch (error) {
    console.error("Error in GET /api/board-edit-requests:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT: Update request status (approve/reject)
export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient();

    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = UpdateRequestSchema.parse(body);

    // Get request details
    const { data: editRequest, error: requestError } = await supabase
      .from("board_edit_requests")
      .select(
        `
        *,
        board:board_id (id, user_id, board_name)
      `
      )
      .eq("id", validatedData.request_id)
      .single();

    if (requestError || !editRequest) {
      return NextResponse.json({ error: "Request not found" }, { status: 404 });
    }

    // Check if user is the board owner
    if (editRequest.board.user_id !== user.id) {
      return NextResponse.json(
        { error: "Only the board owner can update requests" },
        { status: 403 }
      );
    }

    // Update request status
    const { data: updatedRequest, error: updateError } = await supabase
      .from("board_edit_requests")
      .update({
        status: validatedData.action === "approve" ? "approved" : "rejected",
        responded_at: new Date().toISOString(),
      })
      .eq("id", validatedData.request_id)
      .select()
      .single();

    if (updateError) {
      console.error("Error updating request:", updateError);
      return NextResponse.json(
        { error: "Failed to update request" },
        { status: 500 }
      );
    }

    // If approved, create board share
    if (validatedData.action === "approve") {
      console.log("🔍 BOARD SHARE CREATION - Creating board share:", {
        board_id: editRequest.board_id,
        shared_by_user_id: user.id,
        shared_with_user_id: editRequest.requester_user_id,
        requester_email: editRequest.requester_email,
      });

      // First check if a share already exists
      const { data: existingShare, error: checkError } = await supabase
        .from("board_shares")
        .select("id, can_edit")
        .eq("board_id", editRequest.board_id)
        .eq("shared_with_user_id", editRequest.requester_user_id)
        .single();

      console.log("🔍 BOARD SHARE CREATION - Existing share check:", {
        existingShare,
        checkError,
        hasExistingShare: !!existingShare,
      });

      if (existingShare) {
        // Update existing share
        const { data: shareData, error: shareError } = await supabase
          .from("board_shares")
          .update({
            can_view: true,
            can_edit: true,
            can_duplicate: false,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingShare.id)
          .select();

        console.log("🔍 BOARD SHARE CREATION - Board share update result:", {
          shareData,
          shareError,
        });

        if (shareError) {
          console.error("Error updating board share:", shareError);
          return NextResponse.json(
            { error: "Failed to grant edit access" },
            { status: 500 }
          );
        }
      } else {
        // Create new share
        const { data: shareData, error: shareError } = await supabase
          .from("board_shares")
          .insert({
            board_id: editRequest.board_id,
            shared_by_user_id: user.id,
            shared_with_user_id: editRequest.requester_user_id,
            can_view: true,
            can_edit: true,
            can_duplicate: false,
            created_at: new Date().toISOString(),
          })
          .select();

        console.log("🔍 BOARD SHARE CREATION - Board share creation result:", {
          shareData,
          shareError,
        });

        if (shareError) {
          console.error("Error creating board share:", shareError);
          return NextResponse.json(
            { error: "Failed to grant edit access" },
            { status: 500 }
          );
        }
      }
    }

    // Create notification for requester
    console.log(
      "🔔 NOTIFICATION CREATION - Creating notification for requester:",
      {
        requester_user_id: editRequest.requester_user_id,
        action: validatedData.action,
        board_name: editRequest.board.board_name,
      }
    );

    try {
      const baseUrl =
        process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

      const notificationPayload = {
        user_id: editRequest.requester_user_id,
        type: validatedData.action === "approve" ? "success" : "info",
        title: `Request ${
          validatedData.action === "approve" ? "Approved" : "Rejected"
        }`,
        message: `Your edit access request for "${
          editRequest.board.board_name
        }" has been ${
          validatedData.action === "approve" ? "approved" : "rejected"
        }`,
        category: "board_access",
        source: "board_edit_request_response",
        action_url:
          validatedData.action === "approve"
            ? `${baseUrl}/dashboard/board/${editRequest.board_id}`
            : undefined,
        action_label:
          validatedData.action === "approve" ? "View Board" : undefined,
        metadata: {
          board_id: editRequest.board_id,
          request_id: editRequest.id,
          board_title: editRequest.board.board_name,
          action: validatedData.action,
        },
      };

      console.log(
        "🔔 NOTIFICATION CREATION - Notification payload:",
        notificationPayload
      );

      const notificationResponse = await fetch(
        `${baseUrl}/api/user-notifications`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-system-call": "true",
          },
          body: JSON.stringify(notificationPayload),
        }
      );

      console.log(
        "🔔 NOTIFICATION CREATION - Response status:",
        notificationResponse.status
      );
      const responseText = await notificationResponse.text();
      console.log("🔔 NOTIFICATION CREATION - Response body:", responseText);

      if (!notificationResponse.ok) {
        console.error(
          "🔔 NOTIFICATION CREATION - Failed to create requester notification:",
          notificationResponse.status,
          responseText
        );
      } else {
        console.log(
          "🔔 NOTIFICATION CREATION - Notification created successfully for requester"
        );
      }
    } catch (notificationError) {
      console.error(
        "🔔 NOTIFICATION CREATION - Failed to create requester notification:",
        notificationError
      );
    }

    return NextResponse.json({
      success: true,
      request: updatedRequest,
    });
  } catch (error) {
    console.error("Error in PUT /api/board-edit-requests:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid request data",
          details: error.errors,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
