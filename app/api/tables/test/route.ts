import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import {
  getAllTablesData,
  storeTablesData,
} from "@/app/lib/actions/tables-data";

/**
 * Test endpoint to verify Tables data functionality
 * GET /api/tables/test - Test database connection and basic operations
 */
export async function GET(request: NextRequest) {
  try {
    // Get current user
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "User authentication required" },
        { status: 401 }
      );
    }

    // Get user's NetSuite instances
    const { data: instances, error: instancesError } = await supabase
      .from("user_netsuite_tokens")
      .select("id, netsuite_company")
      .eq("user_id", user.id);

    if (instancesError || !instances || instances.length === 0) {
      return NextResponse.json({
        success: false,
        error: "No NetSuite instances found",
        message: "Please connect a NetSuite instance first",
      });
    }

    const instance = instances[0];

    // Test storing sample data
    const testData = [
      { id: "1", name: "Test Account", type: "Asset" },
      { id: "2", name: "Test Account 2", type: "Liability" },
    ];

    const storeResult = await storeTablesData({
      instanceId: instance.id,
      dataType: "accounts",
      data: testData,
    });

    if (!storeResult.success) {
      return NextResponse.json({
        success: false,
        error: "Failed to store test data",
        details: storeResult.message,
      });
    }

    // Test retrieving data
    const getResult = await getAllTablesData(instance.id);

    if (!getResult.success) {
      return NextResponse.json({
        success: false,
        error: "Failed to retrieve data",
        details: getResult.message,
      });
    }

    return NextResponse.json({
      success: true,
      message: "Tables data functionality working correctly",
      testResults: {
        instanceId: instance.id,
        companyName: instance.netsuite_company,
        storedData: testData,
        retrievedData: getResult.data,
        dataTypes: Object.keys(getResult.data || {}),
      },
    });
  } catch (error) {
    console.error("Test endpoint error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Test failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
