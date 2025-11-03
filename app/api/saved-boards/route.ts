import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { randomUUID } from "crypto";
import { getDemoData, isDemoInstance } from "@/app/lib/demoDataRegistry";

export type SavedBoard = {
  id?: string;
  user_id: string;
  board_name: string;
  description?: string;
  category: string;
  board_config: any;
  elements: any[];
  layout_config: any;
  period_config: any;
  instance_id?: string;
  is_public?: boolean;
  public_key?: string;
  is_template?: boolean;
  thumbnail_url?: string;
  tags?: string[];
  filters?: {
    [key: string]: {
      id: string;
      type:
        | "accounts"
        | "classes"
        | "departments"
        | "locations"
        | "subsidiaries";
      selectedValues: { id: string; name: string }[];
    };
  };
  columns?: {
    incomeStatement: {
      dimensionColumns: {
        dimensionType: string | null;
        selectedValues: { id: string; name: string }[];
      };
      detailLevel?: "summary" | "moderate" | "detailed";
    };
    balanceSheet: {
      dimensionColumns: {
        dimensionType: string | null;
        selectedValues: { id: string; name: string }[];
      };
      detailLevel?: "summary" | "moderate" | "detailed";
    };
    cashFlow: {
      dimensionColumns: {
        dimensionType: string | null;
        selectedValues: { id: string; name: string }[];
      };
      detailLevel?: "summary" | "moderate" | "detailed";
    };
    kpiDashboard: {
      dimensionColumns: {
        dimensionType: string | null;
        selectedValues: { id: string; name: string }[];
      };
      detailLevel?: "summary" | "moderate" | "detailed";
    };
  };
  created_at?: string;
  updated_at?: string;
  last_accessed_at?: string;
  user_permission?: {
    role: "owner" | "editor" | "viewer";
    can_share: boolean;
    can_edit: boolean;
    can_duplicate: boolean;
  };
  is_shared?: boolean;
  financial_data_metadata?: {
    start_date?: string;
    end_date?: string;
    date_range?: string;
    last_updated?: string;
  };
};

// GET: Fetch saved boards for a user
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get("userId");
    const boardId = searchParams.get("boardId");
    const instanceId = searchParams.get("instanceId");

    if (boardId) {
      // Handle demo instance for specific board
      if (isDemoInstance(instanceId)) {
        const demoBoards = getDemoData("boards");
        const demoBoard = demoBoards.find((board: any) => board.id === boardId);

        if (!demoBoard) {
          return NextResponse.json(
            {
              success: false,
              error: "Demo board not found",
            },
            { status: 404 }
          );
        }

        // Add permission data for demo boards
        const boardWithPermissions = {
          ...demoBoard,
          user_permission: {
            role: "owner" as const,
            can_share: true,
            can_edit: true,
            can_duplicate: true,
          },
          is_shared: false,
        };

        return NextResponse.json({
          success: true,
          data: boardWithPermissions,
        });
      }

      // Get specific board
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

      let query = supabase.from("saved_boards").select("*").eq("id", boardId);

      // First, try to get the board without instance filtering to check if it's public
      const { data: boardCheck, error: checkError } = await query.single();

      if (checkError) {
        if (checkError.code === "PGRST116") {
          return NextResponse.json(
            {
              success: false,
              error: "Board not found",
            },
            { status: 404 }
          );
        }
        console.error(
          "[API /api/saved-boards][GET] error fetching board:",
          checkError.message
        );
        return NextResponse.json(
          {
            success: false,
            error: "Failed to fetch board",
          },
          { status: 500 }
        );
      }

      let board;

      // If the board is public, allow access regardless of instance
      if (boardCheck.is_public) {
        // Return the board data directly
        board = boardCheck;
      } else {
        // For private boards, apply instance filtering

        // Add instance filter - be strict about instance matching
        if (instanceId) {
          // Only return boards that match the specific instance
          query = query.eq("instance_id", instanceId);
        } else {
          // Only return boards that have no instance_id (legacy boards)
          query = query.is("instance_id", null);
        }

        const { data: boardData, error } = await query.single();

        if (error) {
          if (error.code === "PGRST116") {
            return NextResponse.json(
              {
                success: false,
                error: "Board not found",
              },
              { status: 404 }
            );
          }
          console.error(
            "[API /api/saved-boards][GET] error fetching board:",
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

        board = boardData;
      }

      // Check if user can access this board
      const isOwner = board.user_id === user.id;
      const isPublic = board.is_public;

      // First check if user has been granted access through board_shares
      // This should take precedence over public access

      // Debug: Check what shares exist for this board (as owner, should bypass RLS)
      const { data: allSharesForBoard, error: allSharesError } = await supabase
        .from("board_shares")
        .select("*")
        .eq("board_id", boardId);

      const { data: share, error: shareError } = await supabase
        .from("board_shares")
        .select("*")
        .eq("board_id", boardId)
        .or(
          `shared_with_user_id.eq.${user.id},shared_with_email.eq.${user.email}`
        )
        .single();

      const debugInfo = {
        share: share
          ? {
              id: share.id,
              shared_with_user_id: share.shared_with_user_id,
              shared_with_email: share.shared_with_email,
              can_edit: share.can_edit,
              can_view: share.can_view,
            }
          : null,
        shareError: shareError
          ? {
              code: shareError.code,
              message: shareError.message,
              details: shareError.details,
            }
          : null,
        hasShare: !!share,
        canEdit: share?.can_edit,
        willUseShare: !shareError && !!share,
        willFallbackToOwnerPublic: shareError || !share,
      };

      // Also log to browser console via response header
      const browserLog = `PERMISSION DEBUG: share=${!!share}, canEdit=${
        share?.can_edit
      }, willUseShare=${!shareError && !!share}`;

      if (!shareError && share) {
        // User has access through sharing, add permission data
        const boardWithPermissions = {
          ...board,
          user_permission: {
            role: share.can_edit ? "editor" : "viewer",
            can_share: share.can_duplicate || false,
            can_edit: share.can_edit || false,
            can_duplicate: share.can_duplicate || false,
          },
          is_shared: true,
        };

        // For shared boards, fetch financial data from the board owner
        let financialDataMetadata = null;
        if (board.instance_id) {
          try {
            const { getFinancialDataForUser } = await import(
              "@/app/lib/supabase"
            );
            const financialData = await getFinancialDataForUser(
              board.user_id,
              board.instance_id
            );

            if (financialData) {
              financialDataMetadata = {
                start_date: financialData.start_date,
                end_date: financialData.end_date,
                date_range: financialData.date_range,
                last_updated: financialData.last_updated,
              };
            }
          } catch (error) {
            console.error(
              "Error fetching financial data for shared board time frame:",
              error
            );
            // Continue without financial data metadata
          }
        }

        const response = NextResponse.json({
          success: true,
          data: {
            ...boardWithPermissions,
            financial_data_metadata: financialDataMetadata,
          },
        });

        // Add debug info to response headers for browser console
        response.headers.set(
          "X-Debug-Permissions",
          `SHARE_USED: can_edit=${share.can_edit}, role=${
            share.can_edit ? "editor" : "viewer"
          }`
        );

        return response;
      }

      // If no share found and not owner, check if board is public
      if (!isOwner && !isPublic) {
        return NextResponse.json(
          {
            success: false,
            error: "Access denied",
          },
          { status: 403 }
        );
      }

      // User is owner or board is public
      const boardWithPermissions = {
        ...board,
        user_permission: isOwner
          ? {
              role: "owner" as const,
              can_share: true,
              can_edit: true,
              can_duplicate: true,
            }
          : {
              role: "viewer" as const,
              can_share: false,
              can_edit: false,
              can_duplicate: false,
            },
        is_shared: !isOwner,
      };

      const response = NextResponse.json({
        success: true,
        data: boardWithPermissions,
      });

      // Add debug info to response headers for browser console
      response.headers.set(
        "X-Debug-Permissions",
        `FALLBACK_USED: isOwner=${isOwner}, isPublic=${isPublic}, can_edit=${boardWithPermissions.user_permission.can_edit}`
      );

      return response;

      // For owners and public boards, fetch financial data to get time frame information
      let financialDataMetadata = null;
      if ((isOwner || isPublic) && board.instance_id) {
        try {
          const { getFinancialDataForUser } = await import(
            "@/app/lib/supabase"
          );
          const financialData = await getFinancialDataForUser(
            board.user_id, // Use board owner's ID for financial data
            board.instance_id
          );

          if (financialData) {
            financialDataMetadata = {
              start_date: financialData.start_date,
              end_date: financialData.end_date,
              date_range: financialData.date_range,
              last_updated: financialData.last_updated,
            };
          }
        } catch (error) {
          console.error("Error fetching financial data for time frame:", error);
          // Continue without financial data metadata
        }
      }

      return NextResponse.json({
        success: true,
        data: {
          ...boardWithPermissions,
          financial_data_metadata: financialDataMetadata,
        },
      });
    }

    if (!userId) {
      return NextResponse.json(
        { error: "User ID is required" },
        { status: 400 }
      );
    }

    // Handle demo instance for board list
    if (isDemoInstance(instanceId)) {
      const demoBoards = getDemoData("boards", userId);

      // Add permission data for all demo boards
      const boardsWithPermissions = demoBoards.map((board: any) => ({
        ...board,
        user_permission: {
          role: "owner" as const,
          can_share: true,
          can_edit: true,
          can_duplicate: true,
        },
        is_shared: false,
      }));

      return NextResponse.json({
        success: true,
        data: boardsWithPermissions,
      });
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

    // Fetch user's own saved boards with instance filter
    let ownBoardsQuery = supabase
      .from("saved_boards")
      .select("*")
      .eq("user_id", userId);

    // Add instance filter - be strict about instance matching
    if (instanceId) {
      // Only return boards that match the specific instance
      ownBoardsQuery = ownBoardsQuery.eq("instance_id", instanceId);
    } else {
      // Only return boards that have no instance_id (legacy boards)
      ownBoardsQuery = ownBoardsQuery.is("instance_id", null);
    }

    const { data: ownBoards, error: ownBoardsError } =
      await ownBoardsQuery.order("updated_at", { ascending: false });

    if (ownBoardsError) {
      console.error(
        "[API /api/saved-boards][GET] error fetching own boards:",
        ownBoardsError.message
      );
      return NextResponse.json(
        {
          success: false,
          error: ownBoardsError.message,
        },
        { status: 500 }
      );
    }

    // Fetch boards where user has permissions (invited to)
    // Step 1: Filter board_shares by shared_with_user_id OR shared_with_email
    const { data: shares, error: sharesError } = await supabase
      .from("board_shares")
      .select("*")
      .or(
        `shared_with_user_id.eq.${user.id},shared_with_email.eq.${user.email}`
      );

    // Step 2: If we have shares, fetch the actual boards from saved_boards
    let processedSharedBoards: any[] = [];
    if (shares && !sharesError && shares.length > 0) {
      const boardIds = shares.map((s) => s.board_id);
      let sharedBoardsQuery = supabase
        .from("saved_boards")
        .select("*")
        .in("id", boardIds);

      // Add instance filter to shared boards as well
      if (instanceId) {
        sharedBoardsQuery = sharedBoardsQuery.eq("instance_id", instanceId);
      } else {
        sharedBoardsQuery = sharedBoardsQuery.is("instance_id", null);
      }

      const { data: sharedBoardsData, error: sharedBoardsError } =
        await sharedBoardsQuery.order("updated_at", { ascending: false });

      if (sharedBoardsError) {
        console.error(
          "[API /api/saved-boards][GET] error fetching shared boards data:",
          sharedBoardsError.message
        );
      } else if (sharedBoardsData) {
        // Create a map of shares by board ID for quick lookup
        const sharesMap = new Map();
        shares.forEach(
          (share: {
            board_id: string;
            can_view?: boolean;
            can_edit?: boolean;
            can_duplicate?: boolean;
          }) => {
            sharesMap.set(share.board_id, share);
          }
        );

        // Process shared boards with their permissions
        processedSharedBoards = sharedBoardsData.map((board) => {
          const share = sharesMap.get(board.id);
          return {
            ...board,
            user_permission: {
              role: share?.can_edit ? "editor" : "viewer",
              can_share: share?.can_duplicate || false,
              can_edit: share?.can_edit || false,
              can_duplicate: share?.can_duplicate || false,
            },
            is_shared: true, // Flag to indicate this is a shared board
          };
        });
      }
    }

    // Combine own boards and shared boards
    const allBoards = [
      ...(ownBoards || []).map((board) => ({
        ...board,
        user_permission: {
          role: "owner",
          can_share: true,
          can_edit: true,
          can_duplicate: true,
        },
        is_shared: false,
      })),
      ...processedSharedBoards,
    ];

    // Sort by updated_at (most recent first)
    allBoards.sort((a, b) => {
      const dateA = new Date(a.updated_at || a.created_at || 0);
      const dateB = new Date(b.updated_at || b.created_at || 0);
      return dateB.getTime() - dateA.getTime();
    });

    return NextResponse.json({
      success: true,
      data: allBoards,
    });
  } catch (error: any) {
    console.error("[API /api/saved-boards][GET] fatal error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}

// POST: Create a new saved board
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      boardName,
      description,
      category,
      elements,
      periodConfig,
      boardConfig,
      layoutConfig,
      instanceId,
      is_public = false,
      is_template = false,
      thumbnail_url,
      tags = [],
      columns = {},
      filters = {},
    } = body;

    // Validate required fields
    if (!boardName || !elements) {
      return NextResponse.json(
        { error: "Board name and elements are required" },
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
      console.error("[API /api/saved-boards][POST] auth error:", authError);
      return NextResponse.json(
        { error: "Authentication required", authError: authError?.message },
        { status: 401 }
      );
    }

    // Check for duplicate name within the same instance
    const { data: existingBoard, error: duplicateError } = await supabase
      .from("saved_boards")
      .select("id, board_name")
      .eq("user_id", user.id)
      .eq("board_name", boardName.trim())
      .eq("instance_id", instanceId || null)
      .single();

    if (duplicateError && duplicateError.code !== "PGRST116") {
      // PGRST116 is "not found" error, which is expected for no duplicates
      console.error(
        "[API /api/saved-boards][POST] duplicate check error:",
        duplicateError
      );
      return NextResponse.json(
        { error: "Failed to check name availability" },
        { status: 500 }
      );
    }

    if (existingBoard) {
      return NextResponse.json(
        {
          success: false,
          error:
            "A dashboard with this name already exists. Please choose a different name.",
        },
        { status: 409 }
      );
    }

    // Prepare insert data with proper public_key handling
    const insertData: any = {
      user_id: user.id,
      owner_email: user.email, // Store the owner's email for notifications
      board_name: boardName,
      description: description || "",
      elements: elements,
      period_config: periodConfig || {},
      board_config: boardConfig || {},
      layout_config: layoutConfig || {},
      instance_id: instanceId || null,
      category: category || "dashboard",
      is_public,
      is_template,
      thumbnail_url,
      tags,
      columns,
      filters,
    };

    // Add public_key if making the board public
    if (is_public) {
      insertData.public_key = randomUUID();
    }

    // Create the board
    const { data: board, error } = await supabase
      .from("saved_boards")
      .insert(insertData)
      .select()
      .single();

    if (error) {
      console.error("[API /api/saved-boards][POST] error:", error);
      console.error("[API /api/saved-boards][POST] error details:", {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      });
      return NextResponse.json(
        {
          success: false,
          error: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: board,
    });
  } catch (error: any) {
    console.error("[API /api/saved-boards][POST] fatal error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}

// PUT: Update an existing saved board
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { boardId, ...updateData } = body;

    if (!boardId) {
      return NextResponse.json(
        { error: "Board ID is required for updates" },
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

    // Check if user owns this board or has edit permissions
    const { data: existingBoard, error: fetchError } = await supabase
      .from("saved_boards")
      .select("user_id")
      .eq("id", boardId)
      .single();

    if (fetchError || !existingBoard) {
      return NextResponse.json(
        {
          success: false,
          error: "Board not found",
        },
        { status: 404 }
      );
    }

    const isOwner = existingBoard.user_id === user.id;
    let canEdit = isOwner;

    // If not owner, check for shared board permissions
    if (!isOwner) {
      const { data: share, error: shareError } = await supabase
        .from("board_shares")
        .select("can_edit")
        .eq("board_id", boardId)
        .or(
          `shared_with_user_id.eq.${user.id},shared_with_email.eq.${user.email}`
        )
        .single();

      if (!shareError && share) {
        canEdit = share.can_edit || false;
      }
    }

    if (!canEdit) {
      return NextResponse.json(
        {
          success: false,
          error: "Access denied - insufficient permissions",
        },
        { status: 403 }
      );
    }

    // Handle public_key generation when making a board public
    if (updateData.is_public && !updateData.public_key) {
      updateData.public_key = randomUUID();
    }

    // Remove public_key when making a board private
    if (updateData.is_public === false) {
      updateData.public_key = null;
    }

    // Map camelCase field names to snake_case for database
    const mappedUpdateData: any = {};

    // Map each field to its database column name
    if (updateData.boardName !== undefined)
      mappedUpdateData.board_name = updateData.boardName;
    if (updateData.description !== undefined)
      mappedUpdateData.description = updateData.description;
    if (updateData.elements !== undefined)
      mappedUpdateData.elements = updateData.elements;
    if (updateData.periodConfig !== undefined)
      mappedUpdateData.period_config = updateData.periodConfig;
    if (updateData.boardConfig !== undefined)
      mappedUpdateData.board_config = updateData.boardConfig;
    if (updateData.layoutConfig !== undefined)
      mappedUpdateData.layout_config = updateData.layoutConfig;
    if (updateData.instanceId !== undefined)
      mappedUpdateData.instance_id = updateData.instanceId;
    if (updateData.category !== undefined)
      mappedUpdateData.category = updateData.category;
    if (updateData.is_public !== undefined)
      mappedUpdateData.is_public = updateData.is_public;
    if (updateData.is_template !== undefined)
      mappedUpdateData.is_template = updateData.is_template;
    if (updateData.thumbnail_url !== undefined)
      mappedUpdateData.thumbnail_url = updateData.thumbnail_url;
    if (updateData.tags !== undefined) mappedUpdateData.tags = updateData.tags;
    if (updateData.public_key !== undefined)
      mappedUpdateData.public_key = updateData.public_key;
    if (updateData.columns !== undefined)
      mappedUpdateData.columns = updateData.columns;
    if (updateData.filters !== undefined)
      mappedUpdateData.filters = updateData.filters;

    // Update the board
    const { data: board, error } = await supabase
      .from("saved_boards")
      .update(mappedUpdateData)
      .eq("id", boardId)
      .select()
      .single();

    if (error) {
      console.error("[API /api/saved-boards][PUT] error:", error.message);
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    if (!board) {
      return NextResponse.json(
        {
          success: false,
          error: "Board not found or access denied",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: board,
    });
  } catch (error: any) {
    console.error("[API /api/saved-boards][PUT] fatal error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}

// DELETE: Delete a saved board
export async function DELETE(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const boardId = searchParams.get("boardId");

    if (!boardId) {
      return NextResponse.json(
        { error: "Board ID is required" },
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

    // Check if user owns this board
    const { data: existingBoard, error: fetchError } = await supabase
      .from("saved_boards")
      .select("user_id")
      .eq("id", boardId)
      .single();

    if (fetchError || !existingBoard) {
      return NextResponse.json(
        {
          success: false,
          error: "Board not found",
        },
        { status: 404 }
      );
    }

    if (existingBoard.user_id !== user.id) {
      return NextResponse.json(
        {
          success: false,
          error: "Access denied",
        },
        { status: 403 }
      );
    }

    // Delete the board
    const { error } = await supabase
      .from("saved_boards")
      .delete()
      .eq("id", boardId)
      .eq("user_id", user.id); // Extra safety check

    if (error) {
      console.error("[API /api/saved-boards][DELETE] error:", error.message);
      return NextResponse.json(
        {
          success: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Board deleted successfully",
    });
  } catch (error: any) {
    console.error("[API /api/saved-boards][DELETE] fatal error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Internal server error",
      },
      { status: 500 }
    );
  }
}
