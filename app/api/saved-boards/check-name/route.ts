import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { boardName, excludeId } = body;

    if (!boardName) {
      return NextResponse.json(
        { error: "Board name is required" },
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

    // Check if a board with this name already exists for the user
    let query = supabase
      .from("saved_boards")
      .select("id, board_name")
      .eq("user_id", user.id)
      .eq("board_name", boardName);

    // If excludeId is provided, exclude that board from the check (useful for updates)
    if (excludeId) {
      query = query.neq("id", excludeId);
    }

    const { data: existingBoards, error } = await query;

    if (error) {
      console.error("[API /api/saved-boards/check-name][POST] error:", error);
      return NextResponse.json(
        { error: "Failed to check board name" },
        { status: 500 }
      );
    }

    const isDuplicate = existingBoards && existingBoards.length > 0;

    return NextResponse.json({
      isDuplicate,
      available: !isDuplicate,
      existingBoards: existingBoards || [],
    });
  } catch (error: any) {
    console.error(
      "[API /api/saved-boards/check-name][POST] fatal error:",
      error
    );
    return NextResponse.json(
      {
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
