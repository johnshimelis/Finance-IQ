import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const publicKey = searchParams.get("publicKey");
    const isPublic = searchParams.get("isPublic");

    console.log(
      "[API /api/boards/lookup][GET] publicKey =",
      publicKey,
      "isPublic =",
      isPublic
    );

    if (!publicKey) {
      return NextResponse.json(
        { error: "Public key is required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // First, try to find the board by public_key in saved_boards table
    console.log(
      "[API /api/boards/lookup][GET] Searching for board with public_key:",
      publicKey
    );
    const { data: board, error: boardError } = await supabase
      .from("saved_boards")
      .select("id, user_id, is_public, public_key, instance_id")
      .eq("public_key", publicKey)
      .single();

    console.log("[API /api/boards/lookup][GET] Board search result:", {
      board,
      boardError,
    });

    if (boardError) {
      console.error(
        "[API /api/boards/lookup][GET] error fetching board by public_key:",
        boardError.message
      );

      // If not found by public_key, try to find by ID (in case the publicKey is actually the board ID)
      console.log(
        "[API /api/boards/lookup][GET] Trying to find board by ID:",
        publicKey
      );
      const { data: boardById, error: boardByIdError } = await supabase
        .from("saved_boards")
        .select("id, user_id, is_public, public_key, instance_id")
        .eq("id", publicKey)
        .single();

      console.log("[API /api/boards/lookup][GET] Board by ID search result:", {
        boardById,
        boardByIdError,
      });

      if (boardByIdError) {
        console.error(
          "[API /api/boards/lookup][GET] error fetching board by ID:",
          boardByIdError.message
        );
        return NextResponse.json({ error: "Board not found" }, { status: 404 });
      }

      // Return the board found by ID
      console.log(
        "[API /api/boards/lookup][GET] Returning board found by ID:",
        boardById
      );
      return NextResponse.json({
        success: true,
        data: {
          boardId: boardById.id,
          userId: boardById.user_id,
          isPublic: boardById.is_public,
          publicKey: boardById.public_key,
          instanceId: boardById.instance_id,
          useDemoInstance:
            boardById.instance_id === "demo-instance" || !boardById.instance_id,
        },
      });
    }

    // Return the board found by public_key
    console.log(
      "[API /api/boards/lookup][GET] Returning board found by public_key:",
      board
    );
    return NextResponse.json({
      success: true,
      data: {
        boardId: board.id,
        userId: board.user_id,
        isPublic: board.is_public,
        publicKey: board.public_key,
        instanceId: board.instance_id,
        useDemoInstance:
          board.instance_id === "demo-instance" || !board.instance_id,
      },
    });
  } catch (error: any) {
    console.error("[API /api/boards/lookup][GET] fatal error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
