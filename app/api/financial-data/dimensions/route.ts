import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { getDemoData } from "@/app/lib/demoDataRegistry";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get("userId");
    const instanceId = searchParams.get("instanceId");
    const dimensionType = searchParams.get("dimensionType"); // classes, departments, locations, subsidiaries

    if (!userId || !instanceId || !dimensionType) {
      return NextResponse.json(
        { success: false, error: "Missing required parameters" },
        { status: 400 }
      );
    }

    // Handle demo mode
    if (instanceId === "demo-instance") {
      console.log("=== DEMO MODE: Returning demo dimension data ===");

      const demoData = getDemoData(dimensionType as any);
      const dimensionValues = (demoData as any[]).map((item: any) => ({
        id: item.name || item.id,
        name: item.name || item.fullname || item.legalname || "Unnamed",
      }));

      return NextResponse.json({
        success: true,
        data: dimensionValues,
      });
    }

    // Query financial data from database
    const supabase = await createClient();

    const { data: financialData, error } = await supabase
      .from("financial_data")
      .select("financial_data")
      .eq("user_id", userId)
      .eq("instance_id", instanceId)
      .single();

    if (error) {
      console.error("Error fetching financial data:", error);
      return NextResponse.json(
        { success: false, error: "Failed to fetch financial data" },
        { status: 500 }
      );
    }

    if (!financialData?.financial_data) {
      return NextResponse.json(
        {
          success: false,
          error: "No financial data found. Please sync your data first.",
        },
        { status: 404 }
      );
    }

    // Extract unique dimension values from financial data
    const dimensionValues = new Set<string>();
    const financialDataObj = financialData.financial_data;

    // Map dimension types to field names
    const fieldMapping: Record<string, string> = {
      accounts: "account_name",
      classes: "class_name",
      departments: "department_name",
      locations: "location_name",
      subsidiaries: "subsidiary_name",
    };

    const fieldName = fieldMapping[dimensionType];
    if (!fieldName) {
      return NextResponse.json(
        { success: false, error: "Invalid dimension type" },
        { status: 400 }
      );
    }

    // Iterate through all periods and extract unique values
    Object.values(financialDataObj).forEach((periodData: any) => {
      if (Array.isArray(periodData)) {
        periodData.forEach((item: any) => {
          const value = item[fieldName];
          if (
            value &&
            value !== "(No Class)" &&
            value !== "(No Department)" &&
            value !== "(No Location)" &&
            value !== "(No Subsidiary)" &&
            value.trim() !== ""
          ) {
            dimensionValues.add(value);
          }
        });
      }
    });

    // Convert to array format
    const result = Array.from(dimensionValues).map((value) => ({
      id: value,
      name: value,
    }));

    console.log(`=== EXTRACTED ${dimensionType.toUpperCase()} DIMENSIONS ===`);
    console.log(
      `Found ${result.length} unique values:`,
      result.map((r) => r.name)
    );
    const firstPeriodData = Object.values(financialDataObj)[0];
    console.log(
      "Sample financial data item:",
      JSON.stringify(
        Array.isArray(firstPeriodData) ? firstPeriodData[0] : firstPeriodData,
        null,
        2
      )
    );
    console.log("=== END EXTRACTED DIMENSIONS ===");

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error("Error in dimensions API:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
