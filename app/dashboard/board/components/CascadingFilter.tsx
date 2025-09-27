import React, { useState, useEffect, useRef } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { useDataFetch } from "@/app/hooks/useDataFetch";

interface FilterValue {
  id: string;
  name: string;
}

interface CascadingFilterProps {
  selectedType: string;
  selectedValue: string;
  onTypeChange: (type: string) => void;
  onValueChange: (value: string) => void;
  onClear: () => void;
}

const dashboardTypes = [
  { id: "accounts", name: "Accounts" },
  { id: "classes", name: "Classes" },
  { id: "departments", name: "Departments" },
  { id: "locations", name: "Locations" },
  { id: "subsidiaries", name: "Subsidiaries" },
];

const tableConfigs = {
  accounts: {
    query: "SELECT id, acctnumber, accountsearchdisplaynamecopy, issummary, isinactive FROM account",
    displayField: "accountsearchdisplaynamecopy",
  },
  classes: {
    query: "SELECT id, name, fullname, isinactive FROM classification",
    displayField: "name",
  },
  departments: {
    query: "SELECT id, name, fullname, isinactive FROM department",
    displayField: "name",
  },
  locations: {
    query: "SELECT id, name, fullname, isinactive FROM location",
    displayField: "name",
  },
  subsidiaries: {
    query: "SELECT id, name, isinactive FROM subsidiary",
    displayField: "name",
  },
};

export default function CascadingFilter({
  selectedType,
  selectedValue,
  onTypeChange,
  onValueChange,
  onClear,
}: CascadingFilterProps) {
  const [isValueDropdownOpen, setIsValueDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [values, setValues] = useState<FilterValue[]>([]);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { selectedInstance } = useNetSuiteInstance();

  const { data, loading, error, fetchData } = useDataFetch<{ items: any[] }>({
    initialData: { items: [] },
    onSuccess: (data) => {
      if (data?.items) {
        const config = tableConfigs[selectedType as keyof typeof tableConfigs];
        if (config) {
          const valueList = data.items
            .filter((item: any) => !item.isinactive)
            .map((item: any) => ({
              id: item.id,
              name: item[config.displayField] || item.name || "Unnamed",
            }));
          setValues(valueList);
        }
      }
    },
    onError: (error) => {
      console.error(`Error fetching ${selectedType}:`, error);
    },
  });

  const fetchValues = async (type: string) => {
    if (!selectedInstance?.netsuite_company || !type) {
      return;
    }

    const config = tableConfigs[type as keyof typeof tableConfigs];
    if (!config) return;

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
      console.error(`Error fetching ${type}:`, err);
    }
  };

  useEffect(() => {
    if (selectedType) {
      fetchValues(selectedType);
    } else {
      setValues([]);
    }
  }, [selectedType, selectedInstance]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsValueDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredValues = values.filter((value) =>
    value.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const selectedValueObj = values.find(v => v.id === selectedValue);
  const hasSelection = selectedType || selectedValue;

  return (
    <div className="flex items-center gap-2">
      {/* Type Selector */}
      <Select value={selectedType || ""} onValueChange={onTypeChange}>
        <SelectTrigger className="w-[140px] border-[#0074C7]/20 bg-white">
          <SelectValue placeholder="Select type" />
        </SelectTrigger>
        <SelectContent className="bg-card">
          {dashboardTypes.map((type) => (
            <SelectItem key={type.id} value={type.id}>
              {type.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Value Selector */}
      {selectedType && (
        <div className="relative w-[200px]" ref={dropdownRef}>
          <div
            className={cn(
              "min-h-[2.5rem] px-3 py-2 border border-[#0074C7]/20 rounded-md bg-white cursor-pointer flex items-center justify-between",
              isValueDropdownOpen && "ring-2 ring-ring ring-offset-2"
            )}
            onClick={() => setIsValueDropdownOpen(!isValueDropdownOpen)}
          >
            <span className={cn(
              "text-sm truncate",
              selectedValueObj ? "text-foreground" : "text-muted-foreground"
            )}>
              {selectedValueObj ? selectedValueObj.name : `Select ${selectedType.slice(0, -1)}...`}
            </span>
            <ChevronDown className={cn("h-4 w-4 transition-transform", isValueDropdownOpen && "rotate-180")} />
          </div>

          {/* Value Dropdown */}
          {isValueDropdownOpen && (
            <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-background border border-border rounded-md shadow-lg max-h-64 overflow-hidden">
              {/* Search Input */}
              <div className="p-2 border-b border-border">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder={`Search ${selectedType}...`}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8 h-8"
                  />
                </div>
              </div>

              {/* Values List */}
              <div className="max-h-48 overflow-y-auto">
                {loading ? (
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    Loading...
                  </div>
                ) : filteredValues.length > 0 ? (
                  filteredValues.map((value) => {
                    const isSelected = selectedValue === value.id;
                    return (
                      <button
                        key={value.id}
                        onClick={() => {
                          onValueChange(value.id);
                          setIsValueDropdownOpen(false);
                          setSearchTerm("");
                        }}
                        className={cn(
                          "w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent text-left",
                          isSelected && "bg-accent"
                        )}
                      >
                        <div className={cn("w-4 h-4 border border-border rounded flex items-center justify-center", isSelected && "bg-primary border-primary")}>
                          {isSelected && <Check className="h-3 w-3 text-primary-foreground" />}
                        </div>
                        <span className="truncate">{value.name}</span>
                      </button>
                    );
                  })
                ) : (
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    No items found
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Clear Button */}
      {hasSelection && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClear}
          className="h-10 px-3 text-muted-foreground hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
}