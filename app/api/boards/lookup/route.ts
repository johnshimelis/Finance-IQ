import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const publicKey = searchParams.get("publicKey");
    const isPublic = searchParams.get("isPublic");

    if (!publicKey) {
      return NextResponse.json(
        { error: "Public key is required" },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    // First, try to find the board by public_key in saved_boards table
    const { data: board, error: boardError } = await supabase
      .from("saved_boards")
      .select("id, user_id, is_public, public_key, instance_id")
      .eq("public_key", publicKey)
      .single();

    if (boardError) {
      // If not found by public_key, try to find by ID (in case the publicKey is actually the board ID)
      const { data: boardById, error: boardByIdError } = await supabase
        .from("saved_boards")
        .select("id, user_id, is_public, public_key, instance_id")
        .eq("id", publicKey)
        .single();

      if (boardByIdError) {
        return NextResponse.json({ error: "Board not found" }, { status: 404 });
      }

      // Return the board found by ID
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
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
