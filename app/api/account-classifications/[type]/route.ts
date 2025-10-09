import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

// Default classification data (should match the main route)
const defaultClassifications = [
  { Name: "Income", NetSuiteType: "Income", Default: "*" },
  {
    Name: "Cost of Goods Sold",
    NetSuiteType: "Cost of Goods Sold",
    Default: "*",
  },
  { Name: "COGS Depreciation", NetSuiteType: "Cost of Goods Sold" },
  { Name: "Operating Expenses", NetSuiteType: "Expense", Default: "*" },
  { Name: "General Depreciation", NetSuiteType: "Expense" },
  { Name: "Amortisation", NetSuiteType: "Expense" },
  { Name: "Interest Income", NetSuiteType: "Other Income" },
  { Name: "Other Income", NetSuiteType: "Other Income", Default: "*" },
  { Name: "Interest Expenses", NetSuiteType: "Other Expense" },
  { Name: "Tax Expenses", NetSuiteType: "Other Expense" },
  { Name: "Other Expenses", NetSuiteType: "Other Expense", Default: "*" },
  { Name: "Cash & Equivalents", NetSuiteType: "Bank", Default: "*" },
  {
    Name: "Accounts Receivable",
    NetSuiteType: "Accounts Receivable",
    Default: "*",
  },
  { Name: "Inventory", NetSuiteType: "Other Current Asset", Default: "*" },
  { Name: "Work in Progress", NetSuiteType: "Other Current Asset" },
  { Name: "Fixed Assets", NetSuiteType: "Fixed Asset", Default: "*" },
  { Name: "Other Non-Current Assets", NetSuiteType: "Other Asset" },
  { Name: "Credit Card", NetSuiteType: "Credit Card", Default: "*" },
  { Name: "Accounts Payable", NetSuiteType: "Accounts Payable", Default: "*" },
  { Name: "Short Term Debt", NetSuiteType: "Short Term Debt", Default: "*" },
  { Name: "Tax Liability", NetSuiteType: "Tax Liability", Default: "*" },
  { Name: "Deferred Revenue", NetSuiteType: "Deferred Revenue", Default: "*" },
  {
    Name: "Other Current Liabilities",
    NetSuiteType: "Other Current Liabilities",
    Default: "*",
  },
  { Name: "Long Term Debt", NetSuiteType: "Long Term Debt", Default: "*" },
  { Name: "Deferred Taxes", NetSuiteType: "Deferred Taxes" },
  {
    Name: "Other Non-Current Liabilities",
    NetSuiteType: "Other Non-Current Liabilities",
  },
  { Name: "Other Equity", NetSuiteType: "Equity", Default: "*" },
  { Name: "Dividends", NetSuiteType: "Equity" },
  { Name: "Retained Earnings", NetSuiteType: "Equity" },
  { Name: "Net Income", NetSuiteType: "Equity" },
];

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ type: string }> }
) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value;
          },
        },
      }
    );

    // Get the current user
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { currentName } = await request.json();
    const resolvedParams = await params;
    const type = resolvedParams.type
      ? decodeURIComponent(resolvedParams.type)
      : "";

    if (!type) {
      return NextResponse.json(
        { error: "Type parameter is required" },
        { status: 400 }
      );
    }

    // Get current mappings
    const { data: existingData } = await supabase
      .from("account_classifications")
      .select("mappings")
      .eq("user_id", user.id)
      .single();

    // Update or create mappings object
    const mappings = existingData?.mappings || {};
    if (currentName === null) {
      delete mappings[type];
    } else {
      mappings[type] = currentName;
    }

    // Upsert the record
    const { error: dbError } = await supabase
      .from("account_classifications")
      .upsert({
        user_id: user.id,
        mappings,
        updated_at: new Date().toISOString(),
      });

    if (dbError) {
      return NextResponse.json(
        { error: "Failed to save classification" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
