import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { boardName, instanceId, excludeId } = body;

    if (!boardName || !boardName.trim()) {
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

    // Check for duplicate name within the same instance
    let query = supabase
      .from("saved_boards")
      .select("id, board_name")
      .eq("user_id", user.id)
      .eq("board_name", boardName.trim())
      .eq("instance_id", instanceId || null);

    // Exclude a specific board ID if provided (useful when updating existing board)
    if (excludeId) {
      query = query.neq("id", excludeId);
    }

    const { data: existingBoard, error } = await query.single();

    if (error && error.code !== "PGRST116") {
      // PGRST116 is "not found" error, which is expected for no duplicates
      console.error("[API /api/saved-boards/check-name][POST] error:", error);
      return NextResponse.json(
        { error: "Failed to check name availability" },
        { status: 500 }
      );
    }

    const isDuplicate = !!existingBoard;

    return NextResponse.json({
      success: true,
      isDuplicate,
      available: !isDuplicate,
    });
  } catch (error: any) {
    console.error("[API /api/saved-boards/check-name][POST] error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
