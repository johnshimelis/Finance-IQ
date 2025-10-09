import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;
    const boardId = searchParams.get("board_id");

    if (!boardId) {
      return NextResponse.json(
        { error: "board_id is required" },
        { status: 400 }
      );
    }

    // Get current user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Test 1: Query board_shares as the current user (with RLS)
    const { data: userShares, error: userSharesError } = await supabase
      .from("board_shares")
      .select("*")
      .eq("board_id", boardId);

    // Test 2: Query board_shares with specific user ID filter
    const { data: specificShares, error: specificSharesError } = await supabase
      .from("board_shares")
      .select("*")
      .eq("board_id", boardId)
      .eq("shared_with_user_id", user.id);

    // Test 3: Query board_shares with email filter
    const { data: emailShares, error: emailSharesError } = await supabase
      .from("board_shares")
      .select("*")
      .eq("board_id", boardId)
      .eq("shared_with_email", user.email);

    // Test 4: Query board_shares with OR condition (what the API actually does)
    const { data: orShares, error: orSharesError } = await supabase
      .from("board_shares")
      .select("*")
      .eq("board_id", boardId)
      .or(
        `shared_with_user_id.eq.${user.id},shared_with_email.eq.${user.email}`
      );

    return NextResponse.json({
      success: true,
      debug: {
        currentUser: {
          id: user.id,
          email: user.email,
        },
        boardId,
        tests: {
          userShares: {
            data: userShares,
            error: userSharesError,
            count: userShares?.length || 0,
          },
          specificShares: {
            data: specificShares,
            error: specificSharesError,
            count: specificShares?.length || 0,
          },
          emailShares: {
            data: emailShares,
            error: emailSharesError,
            count: emailShares?.length || 0,
          },
          orShares: {
            data: orShares,
            error: orSharesError,
            count: orShares?.length || 0,
          },
        },
        analysis: {
          canSeeShares: (userShares?.length || 0) > 0,
          canSeeByUserId: (specificShares?.length || 0) > 0,
          canSeeByEmail: (emailShares?.length || 0) > 0,
          canSeeByOrQuery: (orShares?.length || 0) > 0,
        },
      },
    });
  } catch (error) {
    console.error("Error in test-rls:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
