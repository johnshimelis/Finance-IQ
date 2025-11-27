import { useState, useEffect, useRef } from "react";
import { defaultReportData } from "../finance-report/constants/reportTemplate";
import { Block } from "../finance-report/types/blocks";

export function useReportLogic(
  initialBlocks?: Block[],
  customTitle?: string,
  customSubtitle?: string
) {
  const [reportData, setReportData] = useState({
    ...defaultReportData,
    title: customTitle || defaultReportData.title,
    subtitle:
      customSubtitle !== undefined
        ? customSubtitle
        : defaultReportData.subtitle,
    // Use initialBlocks if provided, otherwise fall back to default blocks
    blocks: initialBlocks || defaultReportData.blocks,
  });

  // Track if blocks have been initialized to prevent resetting after user changes
  const blocksInitializedRef = useRef(false);
  // Track if title/subtitle have been initialized to prevent resetting after user changes
  const titleSubtitleInitializedRef = useRef(false);

  console.log("reportData in useReportLogic", reportData);
  console.log("initialBlocks in defult blocks", defaultReportData.blocks);

  // Update blocks when initialBlocks changes - but only on initial load
  useEffect(() => {
    if (initialBlocks && !blocksInitializedRef.current) {
      setReportData((prev) => ({
        ...prev,
        blocks: initialBlocks,
      }));
      blocksInitializedRef.current = true;
    }
  }, [initialBlocks]);

  // Update title and subtitle when they change - but only on initial load
  useEffect(() => {
    if (!titleSubtitleInitializedRef.current) {
      if (customTitle !== undefined || customSubtitle !== undefined) {
        setReportData((prev) => ({
          ...prev,
          ...(customTitle !== undefined && { title: customTitle }),
          ...(customSubtitle !== undefined && { subtitle: customSubtitle }),
        }));
        titleSubtitleInitializedRef.current = true;
      }
    }
  }, [customTitle, customSubtitle]);

  // Chart data for revenue growth visualization
  const chartData = [
    {
      id: "revenue",
      label: "Revenue Growth",
      color: "#0f766e", // fathom-teal
      chartType: "line" as const,
      data: [
        {
          date: "2024-01-01",
          shortDate: "Q1",
          value: 500000,
          month: 1,
          year: 2024,
        },
        {
          date: "2024-04-01",
          shortDate: "Q2",
          value: 620000,
          month: 4,
          year: 2024,
        },
        {
          date: "2024-07-01",
          shortDate: "Q3",
          value: 700000,
          month: 7,
          year: 2024,
        },
        {
          date: "2024-10-01",
          shortDate: "Q4",
          value: 750000,
          month: 10,
          year: 2024,
        },
      ],
    },
  ];

  const handleContentChange = (field: keyof typeof reportData, value: any) => {
    setReportData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleTableDataChange = (
    data: typeof defaultReportData.quarterlyTableData
  ) => {
    setReportData((prev) => ({
      ...prev,
      quarterlyTableData: data,
    }));
  };

  const handleTableHeaderChange = (
    headers: typeof defaultReportData.quarterlyTableHeaders
  ) => {
    setReportData((prev) => ({
      ...prev,
      quarterlyTableHeaders: headers,
    }));
  };

  const handleTextContentChange = (
    field: keyof typeof reportData,
    value: string
  ) => {
    setReportData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // Handle block updates
  const handleBlockUpdate = (blocks: Block[]) => {
    setReportData((prev) => ({
      ...prev,
      blocks: blocks.map((block) => ({
        ...block,
        id: block.id || crypto.randomUUID(), // Ensure each block has an ID
      })),
    }));
  };

  const handleBlockUpdateFn = (updateFn: (prevBlocks: Block[]) => Block[]) => {
    setReportData((prev) => ({
      ...prev,
      blocks: updateFn(prev.blocks).map((block) => ({
        ...block,
        id: block.id || crypto.randomUUID(),
      })),
    }));
  };

  return {
    reportData,
    handleContentChange,
    handleTableDataChange,
    handleTableHeaderChange,
    handleTextContentChange,
    handleBlockUpdate,
    handleBlockUpdateFn,
    chartData,
  };
}
