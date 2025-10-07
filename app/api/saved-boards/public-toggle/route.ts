import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { randomUUID } from "crypto";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { boardId, makePublic } = body;

    console.log(
      "[API /api/saved-boards/public-toggle][POST] boardId =",
      boardId,
      "makePublic =",
      makePublic
    );

    if (!boardId) {
      return NextResponse.json(
        { error: "Board ID is required" },
        { status: 400 }
      );
    }

    // Authenticate the request
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    console.log(
      "[API /api/saved-boards/public-toggle][POST] auth user =",
      user.id
    );

    // Check if user owns this board
    const { data: existingBoard, error: fetchError } = await supabase
      .from("saved_boards")
      .select("user_id, is_public, public_key")
      .eq("id", boardId)
      .single();

    if (fetchError || !existingBoard) {
      console.error(
        "[API /api/saved-boards/public-toggle][POST] error fetching board:",
        fetchError?.message
      );
      return NextResponse.json(
        {
          success: false,
          error: "Board not found",
        },
        { status: 404 }
      );
    }

    if (existingBoard.user_id !== user.id) {
      return NextResponse.json(
        {
          success: false,
          error: "Access denied",
        },
        { status: 403 }
      );
    }

    let publicKey = existingBoard.public_key;

    if (makePublic && !publicKey) {
      // Generate a public key if making public and none exists
      publicKey = randomUUID();
    }

    // Update the board's public status
    console.log(
      "[API /api/saved-boards/public-toggle][POST] updating board with:",
      {
        boardId,
        makePublic,
        publicKey: makePublic ? publicKey : null,
        userId: user.id,
      }
    );

    const { data: board, error } = await supabase
      .from("saved_boards")
      .update({
        is_public: makePublic,
        public_key: makePublic ? publicKey : null,
      })
      .eq("id", boardId)
      .eq("user_id", user.id) // Extra safety check
      .select()
      .single();

    if (error) {
      console.error(
        "[API /api/saved-boards/public-toggle][POST] error updating board:",
        error.message,
        "Error details:",
        error
      );
      return NextResponse.json(
        {
          success: false,
          error: "Failed to update board",
        },
        { status: 500 }
      );
    }

    console.log("[API /api/saved-boards/public-toggle][POST] update result:", {
      board,
      is_public: board?.is_public,
      public_key: board?.public_key,
    });

    if (!board) {
      return NextResponse.json(
        {
          success: false,
          error: "Board not found or access denied",
        },
        { status: 404 }
      );
    }

    console.log(
      "[API /api/saved-boards/public-toggle][POST] updated board id =",
      board.id,
      "is_public =",
      board.is_public
    );

    return NextResponse.json({
      success: true,
      data: {
        board,
        publicKey: makePublic ? publicKey : null,
      },
    });
  } catch (error: any) {
    console.error(
      "[API /api/saved-boards/public-toggle][POST] fatal error:",
      error
    );
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
