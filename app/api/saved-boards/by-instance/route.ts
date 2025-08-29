import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get("userId");
    const instanceId = searchParams.get("instanceId");

    console.log(
      "[API /api/saved-boards/by-instance][GET] userId =",
      userId,
      "instanceId =",
      instanceId
    );

    if (!userId || !instanceId) {
      return NextResponse.json(
        { error: "User ID and Instance ID are required" },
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

    // Ensure the user can only access their own data
    if (user.id !== userId) {
      return NextResponse.json(
        { error: "Unauthorized to access this data" },
        { status: 403 }
      );
    }

    // Fetch the most recent saved board for this user and instance combination
    const { data: board, error } = await supabase
      .from("saved_boards")
      .select("*")
      .eq("user_id", userId)
      .eq("instance_id", instanceId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        // No board found for this user/instance combination
        return NextResponse.json({
          success: true,
          data: null, // No saved board exists
        });
      }
      console.error(
        "[API /api/saved-boards/by-instance][GET] error fetching board:",
        error.message
      );
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch board",
        },
        { status: 500 }
      );
    }

    // Update last_accessed_at timestamp
    await supabase
      .from("saved_boards")
      .update({ last_accessed_at: new Date().toISOString() })
      .eq("id", board.id);

    return NextResponse.json({
      success: true,
      data: board,
    });
  } catch (error: any) {
    console.error(
      "[API /api/saved-boards/by-instance][GET] fatal error:",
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
