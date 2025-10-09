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

    const { searchParams } = new URL(request.url);
    const boardId = searchParams.get("board_id");

    if (!boardId) {
      return NextResponse.json(
        { error: "board_id parameter required" },
        { status: 400 }
      );
    }

    // Get board details
    const { data: board, error: boardError } = await supabase
      .from("saved_boards")
      .select("id, user_id, board_name, is_public")
      .eq("id", boardId)
      .single();

    // Check if user is owner
    const isOwner = board && board.user_id === user.id;
    const isPublic = board?.is_public;

    // Check board_shares
    const { data: share, error: shareError } = await supabase
      .from("board_shares")
      .select("can_view, can_edit")
      .eq("board_id", boardId)
      .eq("shared_with_user_id", user.id)
      .single();

    // Calculate access
    let hasAccess = isOwner;
    let canEdit = isOwner;

    if (!isOwner) {
      if (isPublic) {
        hasAccess = true; // Public boards allow edit requests
        canEdit = false; // They don't have edit access yet
      } else {
        hasAccess = share?.can_view || false;
        canEdit = share?.can_edit || false;
      }
    }

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
      },
      board: {
        id: board?.id,
        user_id: board?.user_id,
        board_name: board?.board_name,
        is_public: board?.is_public,
        error: boardError,
      },
      isOwner,
      isPublic,
      share: {
        data: share,
        error: shareError,
      },
      access: {
        hasAccess,
        canEdit,
        canRequestEdit: hasAccess && !canEdit,
      },
    });
  } catch (error) {
    console.error("Debug error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
