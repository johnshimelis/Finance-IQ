import { createClient } from "@/utils/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { getFinancialDataForUser } from "@/app/lib/supabase";
import { getDemoFinancialData } from "@/app/lib/demoData";


// GET: Fetch financial data for a user (public access for public boards)
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get("userId");
    const instanceId = searchParams.get("instanceId");
    const boardId = searchParams.get("boardId");

    // Return error if required parameters are not provided
    if (!userId || !instanceId || !boardId) {
      return NextResponse.json(
        { error: "User ID, Instance ID, and Board ID are required" },
        { status: 400 }
      );
    }

    // Handle demo instance - skip database verification
    if (instanceId === "demo-instance") {
      // For demo mode, we don't need to verify board existence in database
      console.log("=== DEMO MODE: Skipping board verification ===");
    } else {
      // Verify that the board is actually public
      const supabase = await createClient();
      const { data: board, error: boardError } = await supabase
        .from("saved_boards")
        .select("id, is_public, public_key, user_id")
        .eq("id", boardId)
        .eq("is_public", true)
        .single();

      if (boardError || !board) {
        return NextResponse.json(
          { error: "Board not found or not publicly accessible" },
          { status: 404 }
        );
      }

      // Verify the board belongs to the specified user
      if (board.user_id !== userId) {
        return NextResponse.json(
          { error: "Board user mismatch" },
          { status: 403 }
        );
      }
    }

    console.log("=== PUBLIC FINANCIAL DATA API CALLED ===");
    console.log("Fetching data for userId:", userId);
    console.log("Fetching data for instanceId:", instanceId);
    console.log("Board ID:", boardId);

    // Handle demo instance
    if (instanceId === "demo-instance") {
      const demoData = getDemoFinancialData(userId);
      console.log("=== DEMO DATA being returned ===");
      return NextResponse.json({
        success: true,
        data: demoData,
      });
    }

    // Fetch financial data for the user
    const financialData = await getFinancialDataForUser(userId, instanceId);

    // console.log("=== PUBLIC FINANCIAL DATA API RESPONSE ===");
    // console.log("Financial data type:", typeof financialData);
    // console.log(
    //   "Financial data keys:",
    //   financialData ? Object.keys(financialData) : "No data"
    // );
    // console.log("=== END PUBLIC FINANCIAL DATA API ===");

    return NextResponse.json({
      success: true,
      data: financialData,
    });
  } catch (error) {
    console.error("Error in public financial data API:", error);

    // Handle specific error cases
    if (error && typeof error === "object" && "code" in error) {
      if ((error as any).code === "PGRST116") {
        return NextResponse.json(
          {
            success: false,
            error: "No financial data found for this user",
            code: "NO_DATA_FOUND",
          },
          { status: 404 }
        );
      }
    }

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch financial data",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
