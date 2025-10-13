import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

// Temporary debug endpoint to help diagnose NetSuite token storage issues
export async function GET(request: NextRequest) {
  try {
    // Only allow in development mode
    if (process.env.NODE_ENV !== "development") {
      return NextResponse.json(
        { error: "Debug endpoint only available in development" },
        { status: 403 }
      );
    }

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

    // Get URL parameters
    const { searchParams } = new URL(request.url);
    const company = searchParams.get("company");
    const entity = searchParams.get("entity");
    const role = searchParams.get("role");

    console.log("🔍 [DEBUG] NetSuite tokens debug request:", {
      userId: user.id,
      company,
      entity,
      role,
    });

    // 1. Check current database constraints
    const { data: constraints, error: constraintsError } = await supabase
      .from("information_schema.table_constraints")
      .select("*")
      .eq("table_name", "user_netsuite_tokens")
      .eq("constraint_type", "UNIQUE");

    // 2. Get all existing tokens for this user
    const { data: userTokens, error: userTokensError } = await supabase
      .from("user_netsuite_tokens")
      .select("*")
      .eq("user_id", user.id);

    // 3. If specific parameters provided, check what would happen
    let queryResult = null;
    let queryError = null;
    if (company && entity && role) {
      const { data, error } = await supabase
        .from("user_netsuite_tokens")
        .select("id")
        .eq("user_id", user.id)
        .eq("netsuite_entity", entity)
        .eq("netsuite_company", company)
        .eq("netsuite_role", role)
        .single();

      queryResult = data;
      queryError = error;
    }

    // 4. Check for any global conflicts (same entity/company/role by any user)
    let globalConflicts = null;
    if (company && entity && role) {
      const { data, error } = await supabase
        .from("user_netsuite_tokens")
        .select("id, user_id, netsuite_entity, netsuite_company, netsuite_role")
        .eq("netsuite_entity", entity)
        .eq("netsuite_company", company)
        .eq("netsuite_role", role);

      globalConflicts = data;
    }

    const debugInfo = {
      timestamp: new Date().toISOString(),
      user: {
        id: user.id,
        email: user.email,
      },
      parameters: {
        company,
        entity,
        role,
      },
      constraints: constraints || [],
      constraintsError: constraintsError?.message,
      userTokens: userTokens || [],
      userTokensError: userTokensError?.message,
      queryResult: queryResult,
      queryError: queryError
        ? {
            code: queryError.code,
            message: queryError.message,
            details: queryError.details,
            hint: queryError.hint,
          }
        : null,
      globalConflicts: globalConflicts || [],
      analysis: {
        hasExistingRecord: !!queryResult,
        hasGlobalConflicts: globalConflicts && globalConflicts.length > 0,
        wouldBeUpdate: !!queryResult,
        wouldBeInsert: !queryResult,
        potentialConstraintViolations:
          constraints?.map((c) => c.constraint_name) || [],
      },
    };

    console.log("🔍 [DEBUG] Debug info generated:", debugInfo);

    return NextResponse.json(debugInfo);
  } catch (error: any) {
    console.error("❌ [DEBUG] Debug endpoint error:", error);
    return NextResponse.json(
      {
        error: "Debug endpoint failed",
        message: error.message,
        stack: error.stack,
      },
      { status: 500 }
    );
  }
}
