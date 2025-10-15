import React, { useState, useEffect } from "react";
import { CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CreditCard,
  Layers,
  Briefcase,
  MapPin,
  Building,
  Search,
  ChevronDown,
  Check,
  AlertCircle,
  Loader2,
  X,
} from "lucide-react";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { useDataFetch } from "@/app/hooks/useDataFetch";
import { createClient } from "@/utils/supabase/client";

interface TableValueSelectorProps {
  type?: "accounts" | "classes" | "departments" | "locations" | "subsidiaries";
  selectedValue?: {
    id: string;
    name: string;
  };
  onValueSelect: (value: { id: string; name: string }) => void;
  useFinancialDataSource?: boolean;
}

interface TableItem {
  id: string;
  name: string;
  fullname?: string;
  acctnumber?: string;
  accountsearchdisplaynamecopy?: string;
  parent?: string;
  parent_name?: string;
  isinactive?: boolean;
  issummary?: boolean;
  displayName?: string;
  secondaryInfo?: string | null;
}

const tableConfigs = {
  accounts: {
    title: "Select Account",
    icon: <CreditCard className="w-6 h-6" />,
    description: "Choose the specific account for your dashboard",
    color:
      "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800",
    query:
      "SELECT child.id, child.acctnumber, child.accountsearchdisplaynamecopy, child.parent, parentAccount.accountsearchdisplaynamecopy AS parent_account, child.currency, c.name as currency_name, child.issummary, child.isinactive, child.accttype FROM account AS child LEFT JOIN account AS parentAccount ON child.parent = parentAccount.id LEFT JOIN Currency as c ON child.currency = c.id",
    displayField: "accountsearchdisplaynamecopy",
    secondaryField: "acctnumber",
  },
  classes: {
    title: "Select Class",
    icon: <Layers className="w-6 h-6" />,
    description: "Choose the specific class for your dashboard",
    color:
      "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800",
    query:
      "SELECT child.id, child.name, child.fullname, child.parent, parentClass.name AS parent_name, child.isinactive, child.includechildren FROM classification AS child LEFT JOIN classification AS parentClass ON child.parent = parentClass.id",
    displayField: "name",
    secondaryField: "fullname",
  },
  departments: {
    title: "Select Department",
    icon: <Briefcase className="w-6 h-6" />,
    description: "Choose the specific department for your dashboard",
    color:
      "bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800",
    query:
      "SELECT child.id, child.name, child.fullname, child.parent, parentDept.name AS parent_name, child.isinactive, child.includechildren FROM department AS child LEFT JOIN department AS parentDept ON child.parent = parentDept.id",
    displayField: "name",
    secondaryField: "fullname",
  },
  locations: {
    title: "Select Location",
    icon: <MapPin className="w-6 h-6" />,
    description: "Choose the specific location for your dashboard",
    color:
      "bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800",
    query:
      "SELECT child.id, child.name, child.fullname, child.parent, parentLoc.name AS parent_name, child.isinactive, child.includechildren FROM location AS child LEFT JOIN location AS parentLoc ON child.parent = parentLoc.id",
    displayField: "name",
    secondaryField: "fullname",
  },
  subsidiaries: {
    title: "Select Subsidiary",
    icon: <Building className="w-6 h-6" />,
    description: "Choose the specific subsidiary for your dashboard",
    color: "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800",
    query:
      "SELECT child.id, child.name, child.legalname, child.parent, parentSub.name AS parent_name, child.iselimination, child.isinactive FROM subsidiary AS child LEFT JOIN subsidiary AS parentSub ON child.parent = parentSub.id",
    displayField: "name",
    secondaryField: "legalname",
  },
};

export default function TableValueSelector({
  type,
  selectedValue,
  onValueSelect,
  useFinancialDataSource = false,
}: TableValueSelectorProps) {
  const [items, setItems] = useState<TableItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<TableItem[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);

  const { selectedInstance } = useNetSuiteInstance();
  const [userId, setUserId] = useState<string | null>(null);
  const config = type ? tableConfigs[type] : null;

  // Use the same data fetching pattern as UnifiedDashboard
  const { data, loading, error, fetchData } = useDataFetch<{
    items: TableItem[];
  }>({
    initialData: { items: [] },
    onSuccess: (data) => {
      if (data?.items) {
        const itemList = data.items
          .filter((item: TableItem) => !item.isinactive) // Filter out inactive items
          .map((item: TableItem) => ({
            ...item,
            id: item.id,
            name:
              item[config.displayField as keyof TableItem] ||
              item.name ||
              "Unnamed",
          }));

        setItems(itemList);
        setFilteredItems(itemList);
      }
    },
    onError: (error) => {
      console.error("Error fetching items:", error);
    },
  });

  // Get user ID from session
  useEffect(() => {
    const fetchUser = async () => {
      const supabase = createClient();
      const { data } = await supabase.auth.getSession();
      if (data.session) {
        setUserId(data.session.user.id);
      }
    };
    fetchUser();
  }, []);

  // Fetch items using the same pattern as UnifiedDashboard
  const fetchItems = async () => {
    if (!selectedInstance || !config || !userId) {
      return;
    }

    // Handle demo instance
    if (selectedInstance.id === "demo-instance") {
      try {
        const { getAllDemoTablesData } = await import(
          "@/app/lib/demoDataRegistry"
        );
        const demoData = getAllDemoTablesData();
        const tableData = (demoData[type as keyof typeof demoData] as any)[
          type
        ];

        if (tableData) {
          const items = (tableData as any[]).map((item: any) => ({
            ...item,
            id: item.id,
            name:
              item[config.displayField as keyof typeof item] ||
              item.name ||
              "Unnamed",
          }));

          setItems(items);
          setFilteredItems(items);
        }
      } catch (error) {
        console.error("Error loading demo data:", error);
      }
      return;
    }

    // Handle financial data source
    if (useFinancialDataSource) {
      try {
        const response = await fetch(
          `/api/financial-data/dimensions?userId=${userId}&instanceId=${selectedInstance.id}&dimensionType=${type}`
        );
        const result = await response.json();

        if (result.success && result.data) {
          const items = result.data.map((item: any) => ({
            id: item.id,
            name: item.name,
            displayName: item.name,
            secondaryInfo: null,
          }));

          setItems(items);
          setFilteredItems(items);
        } else {
          console.error("Error fetching financial dimensions:", result.error);
        }
      } catch (err) {
        console.error("Error fetching financial dimensions:", err);
      }
      return;
    }

    if (!selectedInstance.netsuite_company) {
      return;
    }

    try {
      await fetchData({
        url: `https://${selectedInstance.netsuite_company}.suitetalk.api.netsuite.com/services/rest/query/v1/suiteql`,
        method: "POST",
        body: {
          q: config.query,
        },
        instanceId: selectedInstance.id,
      });
    } catch (err) {
      console.error("Error fetching items:", err);
    }
  };

  // Fetch items on mount
  useEffect(() => {
    fetchItems();
  }, [type, selectedInstance, userId, useFinancialDataSource]);

  // Filter items based on search term
  useEffect(() => {
    if (!searchTerm) {
      setFilteredItems(items);
    } else {
      const filtered = items.filter((item) => {
        const searchValue = searchTerm.toLowerCase();
        const name = (
          item[config.displayField as keyof TableItem] ||
          item.name ||
          ""
        )
          .toString()
          .toLowerCase();
        const secondary = (item[config.secondaryField as keyof TableItem] || "")
          .toString()
          .toLowerCase();
        return name.includes(searchValue) || secondary.includes(searchValue);
      });
      setFilteredItems(filtered);
    }
  }, [searchTerm, items, config]);

  const handleItemSelect = (item: TableItem) => {
    const displayName =
      item[config.displayField as keyof TableItem] || item.name || "Unnamed";
    const secondaryInfo = item[config.secondaryField as keyof TableItem];
    const fullName = secondaryInfo
      ? `${displayName} (${secondaryInfo})`
      : displayName;

    onValueSelect({
      id: item.id,
      name: fullName.toString(),
    });
    setShowDropdown(false);
    setSearchTerm("");
  };

  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    if (!showDropdown && value) {
      setShowDropdown(true);
    }
  };

  if (!type || !config) {
    return (
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 rounded-lg bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-800">
              <Search className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-medium text-foreground">
                Select Type First
              </h3>
              <p className="text-muted-foreground">
                Choose a dashboard type to select specific values
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white pb-10">
          <div className="p-0">
            <div className="p-4 text-center text-muted-foreground">
              Please select a dashboard type first
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <div className={`p-2 rounded-lg ${config.color}`}>{config.icon}</div>
          <div>
            <h3 className="text-lg font-medium text-foreground">
              {config.title}
            </h3>
            <p className="text-muted-foreground">{config.description}</p>
          </div>
        </div>
      </div>

      {/* Selection Area */}
      <div className="bg-white pb-10">
        <div className="p-0">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="flex items-center gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-[#0074C7]" />
                <span className="text-muted-foreground">Loading {type}...</span>
              </div>
            </div>
          ) : error ? (
            <div className="flex items-center justify-center py-8">
              <div className="flex flex-col items-center gap-2 text-center">
                <AlertCircle className="w-8 h-8 text-red-500" />
                <div>
                  <p className="font-medium text-foreground">
                    Error loading {type}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {typeof error === "string" ? error : "Failed to fetch data"}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={fetchItems}
                  className="mt-2"
                >
                  Try Again
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Search/Selection Input */}
              <div className="relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    value={selectedValue ? selectedValue.name : searchTerm}
                    onChange={(e) => {
                      handleSearchChange(e.target.value);
                    }}
                    onClick={() => {
                      setShowDropdown(true);
                    }}
                    placeholder={`Select ${type.slice(0, -1)}`}
                    className={`w-full pl-10 pr-10 py-3 border border-border rounded-lg text-foreground focus:ring-2 focus:ring-[#0074C7] focus:border-transparent ${
                      selectedValue
                        ? "bg-[#fff] border-[#0074C7]/30"
                        : "bg-white"
                    }`}
                  />
                  {selectedValue ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        onValueSelect({ id: "", name: "" });
                        setSearchTerm("");
                        setShowDropdown(false);
                      }}
                      className="absolute right-2 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0 hover:bg-red-100 hover:text-red-600"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  ) : (
                    <ChevronDown
                      className={`absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground transition-transform ${
                        showDropdown ? "rotate-180" : ""
                      }`}
                    />
                  )}
                </div>

                {/* Dropdown */}
                {showDropdown && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-border rounded-lg shadow-lg z-50 max-h-60 overflow-y-auto">
                    {filteredItems.length === 0 ? (
                      <div className="p-4 text-center text-muted-foreground">
                        {searchTerm
                          ? `No ${type} found matching "${searchTerm}"`
                          : `No ${type} available`}
                      </div>
                    ) : (
                      filteredItems.map((item) => {
                        const displayName =
                          item[config.displayField as keyof TableItem] ||
                          item.name ||
                          "Unnamed";
                        const secondaryInfo =
                          item[config.secondaryField as keyof TableItem];

                        return (
                          <div
                            key={item.id}
                            onClick={() => handleItemSelect(item)}
                            className="p-3 hover:bg-muted cursor-pointer border-b border-border last:border-b-0"
                          >
                            <div className="font-medium text-foreground">
                              {displayName.toString()}
                            </div>
                            {secondaryInfo && (
                              <div className="text-sm text-muted-foreground">
                                {secondaryInfo.toString()}
                              </div>
                            )}
                            {item.parent_name && (
                              <div className="text-xs text-muted-foreground">
                                Parent: {item.parent_name}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Statistics */}
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Badge variant="secondary" className="text-xs">
                    {items.length} available
                  </Badge>
                </div>
                {searchTerm && (
                  <div className="flex items-center gap-1">
                    <Badge variant="outline" className="text-xs">
                      {filteredItems.length} matching
                    </Badge>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Click outside to close dropdown */}
      {showDropdown && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setShowDropdown(false)}
        />
      )}
    </div>
  );
}
