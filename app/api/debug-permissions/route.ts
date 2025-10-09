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

    // Get board details
    const { data: board, error: boardError } = await supabase
      .from("saved_boards")
      .select("id, user_id, board_name, is_public")
      .eq("id", boardId)
      .single();

    if (boardError || !board) {
      return NextResponse.json({ error: "Board not found" }, { status: 404 });
    }

    // Get ALL board shares for this board (as owner, should bypass RLS)
    const { data: allShares, error: allSharesError } = await supabase
      .from("board_shares")
      .select("*")
      .eq("board_id", boardId);

    // Try to get share for current user (this is what the API does)
    const { data: userShare, error: userShareError } = await supabase
      .from("board_shares")
      .select("*")
      .eq("board_id", boardId)
      .or(
        `shared_with_user_id.eq.${user.id},shared_with_email.eq.${user.email}`
      )
      .single();

    // Check if user is owner
    const isOwner = board.user_id === user.id;

    return NextResponse.json({
      success: true,
      debug: {
        currentUser: {
          id: user.id,
          email: user.email,
        },
        board: {
          id: board.id,
          user_id: board.user_id,
          board_name: board.board_name,
          is_public: board.is_public,
        },
        isOwner,
        allShares: allShares?.map((s) => ({
          id: s.id,
          shared_by_user_id: s.shared_by_user_id,
          shared_with_user_id: s.shared_with_user_id,
          shared_with_email: s.shared_with_email,
          can_edit: s.can_edit,
          can_view: s.can_view,
          created_at: s.created_at,
        })),
        userShare: userShare
          ? {
              id: userShare.id,
              shared_by_user_id: userShare.shared_by_user_id,
              shared_with_user_id: userShare.shared_with_user_id,
              shared_with_email: userShare.shared_with_email,
              can_edit: userShare.can_edit,
              can_view: userShare.can_view,
            }
          : null,
        userShareError: userShareError
          ? {
              code: userShareError.code,
              message: userShareError.message,
              details: userShareError.details,
            }
          : null,
        query: {
          board_id: boardId,
          shared_with_user_id: user.id,
          shared_with_email: user.email,
        },
        analysis: {
          hasShares: (allShares?.length || 0) > 0,
          hasUserShare: !!userShare,
          userShareFound: !userShareError,
          expectedPermissions: userShare
            ? {
                role: userShare.can_edit ? "editor" : "viewer",
                can_edit: userShare.can_edit,
                can_view: userShare.can_view,
              }
            : isOwner
            ? {
                role: "owner",
                can_edit: true,
                can_view: true,
              }
            : board.is_public
            ? {
                role: "viewer",
                can_edit: false,
                can_view: true,
              }
            : {
                role: "none",
                can_edit: false,
                can_view: false,
              },
        },
      },
    });
  } catch (error) {
    console.error("Error in debug-permissions:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
