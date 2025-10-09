import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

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

    // Test if we can access the board_edit_requests table
    const { data, error } = await supabase
      .from("board_edit_requests")
      .select("id")
      .limit(1);

    if (error) {
      console.error("Database error:", error);
      return NextResponse.json({
        success: false,
        error: "Database error",
        details: error,
      });
    }

    return NextResponse.json({
      success: true,
      message: "board_edit_requests table is accessible",
      data: data,
    });
  } catch (error) {
    console.error("Test error:", error);
    return NextResponse.json({
      success: false,
      error: "Test failed",
      details: error instanceof Error ? error.message : String(error),
    });
  }
}
