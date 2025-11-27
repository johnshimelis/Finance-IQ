import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const searchParams = request.nextUrl.searchParams;
    const boardId = searchParams.get("board_id");
    const userId = searchParams.get("user_id");

    if (!boardId || !userId) {
      return NextResponse.json(
        { error: "board_id and user_id are required" },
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

    // Get board details
    const { data: board, error: boardError } = await supabase
      .from("saved_boards")
      .select("id, user_id, board_name, is_public")
      .eq("id", boardId)
      .single();

    if (boardError || !board) {
      return NextResponse.json({ error: "Board not found" }, { status: 404 });
    }

    // Get all board shares for this board
    const { data: allShares, error: allSharesError } = await supabase
      .from("board_shares")
      .select("*")
      .eq("board_id", boardId);

    // Get specific share for this user
    const { data: userShare, error: userShareError } = await supabase
      .from("board_shares")
      .select("*")
      .eq("board_id", boardId)
      .or(`shared_with_user_id.eq.${userId},shared_with_email.eq.${user.email}`)
      .single();

    // Get edit requests for this board
    const { data: editRequests, error: editRequestsError } = await supabase
      .from("board_edit_requests")
      .select("*")
      .eq("board_id", boardId);

    return NextResponse.json({
      success: true,
      debug: {
        board,
        currentUser: {
          id: user.id,
          email: user.email,
        },
        requestedUser: {
          id: userId,
        },
        allShares,
        userShare,
        userShareError,
        editRequests,
        query: {
          board_id: boardId,
          shared_with_user_id: userId,
          shared_with_email: user.email,
        },
      },
    });
  } catch (error) {
    console.error("Error in debug-board-shares:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
