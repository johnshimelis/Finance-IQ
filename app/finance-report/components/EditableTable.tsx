import React, { useState, useEffect } from "react";
import EditableContent from "./EditableContent";

interface TableData {
  [key: string]: string;
  period: string;
  revenue: string;
  netIncome: string;
  grossProfitMargin: string;
}

interface TableHeaders {
  [key: string]: string;
  period: string;
  revenue: string;
  netIncome: string;
  grossProfitMargin: string;
}

interface EditableTableProps {
  canEdit?: boolean;
  loggedIn: boolean;
  initialData: TableData[];
  headers: TableHeaders;
  onDataChange: (data: TableData[]) => void;
  onHeaderChange: (headers: TableHeaders) => void;
}

const EditableTable: React.FC<EditableTableProps> = ({
  canEdit,
  loggedIn = true,
  initialData,
  headers,
  onDataChange,
  onHeaderChange,
}) => {
  const [tableData, setTableData] = useState<TableData[]>(initialData);

  // Sync with prop changes
  useEffect(() => {
    setTableData(initialData);
  }, [initialData]);

  const handleCellChange = (
    rowIndex: number,
    field: keyof TableData,
    value: string
  ) => {
    const newData = [...tableData];
    newData[rowIndex] = { ...newData[rowIndex], [field]: value };
    setTableData(newData);
    onDataChange(newData);
  };

  const handleHeaderChange = (field: keyof TableHeaders, value: string) => {
    const newHeaders = { ...headers, [field]: value };
    onHeaderChange(newHeaders);
  };

  return (
    <div className="overflow-x-auto mt-4">
      <table className="w-full border-collapse border border-border dark:border-white rounded-lg overflow-hidden min-w-full">
        <thead>
          <tr className="bg-muted/50">
            <th className="border border-border dark:border-white px-2 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-foreground  min-w-0">
              <EditableContent
                loggedIn={loggedIn}
                initialValue={headers.period}
                onSave={(value) => handleHeaderChange("period", value)}
                className="text-xs sm:text-sm font-semibold text-foreground"
                richText={true}
              />
            </th>
            <th className="border border-border dark:border-white px-2 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-foreground min-w-0">
              <EditableContent
                loggedIn={loggedIn}
                initialValue={headers.revenue}
                onSave={(value) => handleHeaderChange("revenue", value)}
                className="text-xs sm:text-sm font-semibold text-foreground"
                richText={true}
              />
            </th>
            <th className="border border-border dark:border-white px-2 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-foreground min-w-0">
              <EditableContent
                loggedIn={loggedIn}
                initialValue={headers.netIncome}
                onSave={(value) => handleHeaderChange("netIncome", value)}
                className="text-xs sm:text-sm font-semibold text-foreground"
                richText={true}
              />
            </th>
            <th className="border border-border dark:border-white px-2 sm:px-4 py-3 text-left text-xs sm:text-sm font-semibold text-foreground min-w-0">
              <EditableContent
                loggedIn={loggedIn}
                initialValue={headers.grossProfitMargin}
                onSave={(value) =>
                  handleHeaderChange("grossProfitMargin", value)
                }
                className="text-xs sm:text-sm font-semibold text-foreground"
                richText={true}
              />
            </th>
          </tr>
        </thead>
        <tbody>
          {tableData.map((row, rowIndex) => (
            <tr key={rowIndex} className="hover:bg-muted/30">
              <td className="border border-border dark:border-white px-2 sm:px-4 py-2 min-w-0">
                <EditableContent
                  loggedIn={loggedIn}
                  initialValue={row.period}
                  onSave={(value) =>
                    handleCellChange(rowIndex, "period", value)
                  }
                  className="text-xs sm:text-sm font-medium text-foreground"
                  richText={true}
                />
              </td>
              <td className="border border-border dark:border-white px-2 sm:px-4 py-2 min-w-0">
                <EditableContent
                  loggedIn={loggedIn}
                  initialValue={row.revenue}
                  onSave={(value) =>
                    handleCellChange(rowIndex, "revenue", value)
                  }
                  className="text-xs sm:text-sm text-fathom-teal font-semibold"
                  richText={true}
                />
              </td>
              <td className="border border-border dark:border-white px-2 sm:px-4 py-2 min-w-0">
                <EditableContent
                  loggedIn={loggedIn}
                  initialValue={row.netIncome}
                  onSave={(value) =>
                    handleCellChange(rowIndex, "netIncome", value)
                  }
                  className="text-xs sm:text-sm text-fathom-navy dark:text-white font-semibold"
                  richText={true}
                />
              </td>
              <td className="border border-border dark:border-white px-2 sm:px-4 py-2 min-w-0">
                <EditableContent
                  loggedIn={loggedIn}
                  initialValue={row.grossProfitMargin}
                  onSave={(value) =>
                    handleCellChange(rowIndex, "grossProfitMargin", value)
                  }
                  className="text-xs sm:text-sm text-purple-600 font-semibold"
                  richText={true}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default EditableTable;
