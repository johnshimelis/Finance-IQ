    "use client";

    import React, { useRef, useState, useEffect, use } from "react";
    import { Separator } from "@/components/ui/separator";
    import { Permissions } from "./types/permissions";
    // Hooks
    import { useReportLogic } from "@/app/hooks/useReportLogic";
    import { usePDFGenerator } from "@/app/hooks/usePDFGenerator";
    import { useFinanceData } from "./contexts/FinanceDataContext";
    import { AnalysisFilterProvider } from "../board/contexts/AnalysisFilterContext";

    // Components
    import ReportHeader from "./components/ReportHeader";
    import EditableContent from "./components/EditableContent";
    import BlockEditor from "./components/blocks/BlockEditor";
    import ReportSidebar from "./components/ReportSidebar";
    import MiniSidebar from "./components/MiniSidebar";
    import SaveReportDialog from "./components/SaveReportDialog";
    import DownloadingIndicator from "./components/DownloadingIndicator";
    import TablesAndFinancialsModal from "./components/TablesAndFinancialsModal";

    // Sections - keeping only the title section
    import ReportTitleSection from "./components/sections/ReportTitleSection";

    // Types and Utils
    import { type ViewMode } from "./components/DatePicker";
    import {
      type FinancialData,
      type SelectedPeriod,
      handlePeriodChange as handlePeriodChangeUtil,
      standardizeFinancialType,
    } from "./utils/financialDataService";
    import { getTemplateById, type ReportTemplate } from "./utils/reportTemplates";

    // Styles
    import "./styles/styles.css";
    import { cn } from "@/lib/utils";
    import { SavedReport } from "@/app/api/saved-reports/route";
    import { useRouter } from "next/navigation";
    import { FeedbackButton } from "@/components/ui/feedback-button";

    interface FinanceReportViewProps {
      permissions: Permissions;
      initialPeriod: SelectedPeriod | null;
      financialData?: { [key: string]: any[] } | null;
      dateRange?: {
        startDate: string | null;
        endDate: string | null;
      };
      templateBlocks?: any[];
      templateName?: string;
      templateId?: string;
      savedReportId?: string;
      savedReportDescription?: string;
      userId?: string | null;
      isNewReport?: boolean;
      isPublic?: boolean;
      publicReportData?: SavedReport;
      loggedIn?: boolean;
    }

    export default function FinanceReportView({
      permissions,
      initialPeriod,
      financialData: initialFinancialData = null,
      dateRange = { startDate: null, endDate: null },
      templateBlocks = [],
      templateName,
      templateId,
      savedReportId,
      savedReportDescription,
      userId,
      isNewReport = false,
      isPublic = false,
      publicReportData,
      loggedIn = true,
    }: FinanceReportViewProps) {
      const [isScrolled, setIsScrolled] = React.useState(false);
      const reportRef = useRef<HTMLDivElement>(null);

      // Get the context setter to update financial data
      const { setFinancialData: setContextFinancialData } = useFinanceData();

      console.log(
        "initialPeriod inside FinanceReportView",
        initialPeriod,
        "type:",
        typeof initialPeriod,
        "line",
        78
      );

      // Period state - initialized with prop
      const [selectedPeriod, setSelectedPeriod] = useState<SelectedPeriod | null>(
        initialPeriod
      );

      // Financial data state
      const [financialData, setFinancialData] = useState<FinancialData | null>(
        null
      );
      const [isLoadingFinancialData, setIsLoadingFinancialData] = useState(false);
      const [dateError, setDateError] = useState<string | null>(null);

      // Sidebar expansion state
      const [isSidebarVisible, setIsSidebarVisible] = useState(false);
      const [selectedCategory, setSelectedCategory] = useState<string>("");
      const [isTablesModalOpen, setIsTablesModalOpen] = useState(false);

      // Cursor position for block insertion
      const [lastClickPosition, setLastClickPosition] = useState<number>(-1);

      // Ref for scrolling to new components
      const reportContainerRef = useRef<HTMLDivElement>(null);

      // Save dialog state
      const [isSaveDialogOpen, setIsSaveDialogOpen] = useState(false);
      const [isSaving, setIsSaving] = useState(false);
      const [currentSavedReport, setCurrentSavedReport] =
        useState<SavedReport | null>(
          !isNewReport && savedReportId
            ? ({ id: savedReportId } as SavedReport)
            : null
        );

      console.log("currentSavedReport", currentSavedReport);

      // Company name state for PDF header
      const [companyName, setCompanyName] = useState<string>("Your Company");

      // Public access handling
      const [isPublicMode, setIsPublicMode] = useState<boolean>(isPublic);

      // If this is a public report, set the saved report data
      useEffect(() => {
        if (isPublic && publicReportData) {
          setCurrentSavedReport(publicReportData);
          // For public reports, we don't need to fetch financial data
          // as it's already provided or we'll use demo data
        }
      }, [isPublic, publicReportData]);

      const router = useRouter();

      // For saved reports, use the saved report name and description
      const initialTitle = !isNewReport && templateName ? templateName : undefined;
      const initialSubtitle =
        !isNewReport && savedReportDescription !== undefined
          ? savedReportDescription
          : undefined;

      console.log("templateBlocks", templateBlocks);

      const {
        reportData,
        handleContentChange,
        handleTableDataChange,
        handleTableHeaderChange,
        handleTextContentChange,
        handleBlockUpdate,
        chartData,
      } = useReportLogic(templateBlocks, initialTitle, initialSubtitle);

      // Expose PDF generation to parent component
      useEffect(() => {
        // Listen for PDF generation requests from parent
        const handlePDFRequest = async (event: Event) => {
          try {
            const customEvent = event as CustomEvent;
            console.log(
              "PDF generation requested via custom event:",
              customEvent.detail
            );
            await generatePDF();
            console.log("PDF generation completed successfully");
          } catch (error) {
            console.error("PDF generation failed:", error);
          }
        };

        // Add event listener
        window.addEventListener("generatePDF", handlePDFRequest);

        return () => {
          // Cleanup
          window.removeEventListener("generatePDF", handlePDFRequest);
        };
      }, []);

      // Listen for auto-save event triggered after sharing
      useEffect(() => {
        const handleAutoSave = async (event?: Event) => {
          console.log(
            "[AutoSave] Event detail:",
            (event as CustomEvent | undefined)?.detail
          );

          // Debug: Log the current blocks before auto-save
          console.log(
            "🔍 [AutoSave] Current blocks before saving:",
            reportData.blocks
          );
          console.log("🔍 [AutoSave] Blocks length:", reportData.blocks.length);
          console.log("🔍 [AutoSave] First block:", reportData.blocks[0]);

          try {
            const shareDetail = (event as CustomEvent | undefined)?.detail as
              | {
                  shareMode?: "restricted" | "public";
                  invitedUsers?: Array<{
                    email: string;
                    role?: "viewer" | "editor" | "owner";
                  }>;
                }
              | undefined;

            const payload = {
              report_name: reportData.title || "Financial Report",
              description: reportData.subtitle || "",
              template_id: undefined,
              category: "custom",
              report_config: {
                title: reportData.title,
                subtitle: reportData.subtitle,
                description: reportData.executiveSummary,
                header: (reportData as any).headerSettings || undefined,
                // Financial statement titles
                cashFlowTitle: (reportData as any).cashFlowTitle || "",
                balanceSheetTitle: (reportData as any).balanceSheetTitle || "",
                incomeStatementTitle:
                  (reportData as any).incomeStatementTitle || "",
                // Financial statement descriptions
                cashFlowDescription: (reportData as any).cashFlowDescription || "",
                balanceSheetDescription:
                  (reportData as any).balanceSheetDescription || "",
                incomeStatementDescription:
                  (reportData as any).incomeStatementDescription || "",
              },
              blocks: reportData.blocks,
              period_config: selectedPeriod,
              is_public: shareDetail?.shareMode === "public",
            };

            // Log auto-save payload and route
            console.log("[AutoSave] Sending save request", {
              mode:
                !isNewReport && savedReportId
                  ? "PUT /api/saved-reports"
                  : "POST /api/saved-reports",
              payload,
              shareDetail,
            });

            let reportId = savedReportId;

            if (!isNewReport && savedReportId) {
              const res = await fetch("/api/saved-reports", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: savedReportId, ...payload }),
              });
              const json = await res.json().catch(() => ({}));
              reportId = json?.data?.id || savedReportId;
            } else if (userId) {
              const res = await fetch("/api/saved-reports", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
              });
              const json = await res.json().catch(() => ({}));
              reportId = json?.data?.id || reportId;
              if (json?.success && json?.data?.id) {
                setCurrentSavedReport(json.data);

                // Update the URL to reflect the new report ID
                if (isNewReport && json?.data?.id) {
                  console.log(
                    "[AutoSave] New report created, updating URL to:",
                    json.data.id
                  );
                  // Use replace to avoid adding to browser history
                  window.history.replaceState(
                    null,
                    "",
                    `/finance-report/${json.data.id}`
                  );
                }
              }
            }

            // If sharing metadata exists, persist is_public and upsert permissions
            if (reportId && shareDetail) {
              try {
                if (shareDetail.shareMode === "public") {
                  // For public reports, we don't need to call permissions API
                  // The report visibility is handled elsewhere
                  console.log("[AutoSave] Report set to public mode");
                } else if (Array.isArray(shareDetail.invitedUsers)) {
                  // For invited users, we don't need to call permissions API for public toggle
                  // The report visibility is handled elsewhere
                  console.log(
                    "[AutoSave] Report set to private mode with invited users"
                  );

                  // Upsert each invitee
                  await Promise.all(
                    shareDetail.invitedUsers.map((u) => {
                      const payload = {
                        report_id: reportId,
                        grantee_email: u.email,
                        role:
                          u.role === "owner"
                            ? "owner"
                            : u.role === "editor"
                            ? "editor"
                            : "viewer",
                        can_share: u.role === "owner" || u.role === "editor",
                        can_download: true,
                        can_manage_settings: u.role === "owner",
                      };
                      console.log(
                        "[AutoSave] POST /api/report-permissions payload",
                        payload
                      );
                      return fetch("/api/report-permissions", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload),
                      });
                    })
                  );
                }
              } catch (permErr) {
                console.warn("[AutoSave] permission update failed", permErr);
              }
            }

            console.log("[AutoSave] Save request finished");
          } catch (e) {
            console.error("Auto save failed:", e);
          }
        };

        const handleOpenSaveDialog = () => {
          setIsSaveDialogOpen(true);
        };

        window.addEventListener("autoSaveReport", handleAutoSave as EventListener);
        window.addEventListener("openSaveDialog", handleOpenSaveDialog);
        return () => {
          window.removeEventListener(
            "autoSaveReport",
            handleAutoSave as EventListener
          );
          window.removeEventListener("openSaveDialog", handleOpenSaveDialog);
        };
      }, [reportData, selectedPeriod, isNewReport, savedReportId, userId]);

      // Initialize template blocks and title/subtitle into report data on mount
      useEffect(() => {
        if (templateBlocks.length > 0) {
          handleBlockUpdate(templateBlocks);
          // Scroll to top when editor opens with template
          window.scrollTo({ top: 0, behavior: "smooth" });
        }

        // Initialize title and subtitle from template if provided
        if (templateId) {
          // Get template data from ID
          const template = getTemplateById(templateId);

          if (template) {
            // Use template name as title
            handleContentChange("title", template.name);

            // Use template description as subtitle
            if (template.description) {
              handleContentChange("subtitle", template.description);
            }
          }
        }
      }, [templateBlocks, templateId]);

      // Fetch user profile data to get company name
      useEffect(() => {
        const fetchUserProfile = async () => {
          if (userId) {
            try {
              const response = await fetch("/api/profile");
              const result = await response.json();

              if (result.user && result.user.company_name) {
                setCompanyName(result.user.company_name);
              } else if (
                result.user &&
                result.user.first_name &&
                result.user.last_name
              ) {
                setCompanyName(
                  `${result.user.first_name} ${result.user.last_name}'s Company`
                );
              }
            } catch (error) {
              console.error("Error fetching user profile:", error);
            }
          }
        };

        fetchUserProfile();
      }, [userId]);

      // Fetch existing saved report data if editing
      useEffect(() => {
        const fetchSavedReport = async () => {
          if (savedReportId && userId && !isNewReport) {
            try {
              const response = await fetch(`/api/saved-reports?userId=${userId}`);
              const result = await response.json();

              if (result.success) {
                const report = result.data?.find(
                  (r: SavedReport) => r.id === savedReportId
                );
                if (report) {
                  setCurrentSavedReport(report);

                  // Update report data with saved report values
                  if (report.report_config) {
                    const title =
                      report.report_config.title || report.report_name || "";
                    const subtitle =
                      report.report_config.subtitle || report.description || "";

                    // Only update if different from current values to avoid loops
                    if (title !== reportData.title) {
                      handleContentChange("title", title);
                    }

                    if (subtitle !== reportData.subtitle) {
                      handleContentChange("subtitle", subtitle);
                    }

                    // Apply saved header settings if present
                    if (report.report_config.header) {
                      handleContentChange(
                        "headerSettings" as any,
                        report.report_config.header as any
                      );
                    }

                    // Restore financial statement titles (check if property exists, not just truthy)
                    if ("cashFlowTitle" in report.report_config) {
                      handleContentChange(
                        "cashFlowTitle",
                        report.report_config.cashFlowTitle || ""
                      );
                    }
                    if ("balanceSheetTitle" in report.report_config) {
                      handleContentChange(
                        "balanceSheetTitle",
                        report.report_config.balanceSheetTitle || ""
                      );
                    }
                    if ("incomeStatementTitle" in report.report_config) {
                      handleContentChange(
                        "incomeStatementTitle",
                        report.report_config.incomeStatementTitle || ""
                      );
                    }

                    // Restore financial statement descriptions (check if property exists, not just truthy)
                    if ("cashFlowDescription" in report.report_config) {
                      handleContentChange(
                        "cashFlowDescription",
                        report.report_config.cashFlowDescription || ""
                      );
                    }
                    if ("balanceSheetDescription" in report.report_config) {
                      handleContentChange(
                        "balanceSheetDescription",
                        report.report_config.balanceSheetDescription || ""
                      );
                    }
                    if ("incomeStatementDescription" in report.report_config) {
                      handleContentChange(
                        "incomeStatementDescription",
                        report.report_config.incomeStatementDescription || ""
                      );
                    }
                  } else {
                    // If no report_config, use the report name and description directly
                    const title = report.report_name || "";
                    const subtitle = report.description || "";

                    // Only update if different from current values to avoid loops
                    if (title !== reportData.title) {
                      handleContentChange("title", title);
                    }

                    if (subtitle !== reportData.subtitle) {
                      handleContentChange("subtitle", subtitle);
                    }
                  }

                  // Update blocks if they exist
                  if (report.blocks && report.blocks.length > 0) {
                    handleBlockUpdate(report.blocks);
                  }
                }
              }
            } catch (error) {
              console.error("Error fetching saved report:", error);
            }
          }
        };

        fetchSavedReport();
      }, [
        savedReportId,
        userId,
        isNewReport,
        reportData.title,
        reportData.subtitle,
      ]);

      // Always use reportData.blocks - this ensures updates are reflected
      const blocksToUse = reportData.blocks;

      const blocksForPDF = React.useMemo(
        () => [{ id: "title-section", type: "title" }, ...reportData.blocks],
        [reportData.blocks]
      );

      const { handleGeneratePDF: generatePDF, isGenerating } = usePDFGenerator(
        reportRef,
        blocksForPDF,
        `${selectedPeriod?.viewMode || "monthly"}-${
          selectedPeriod?.year || "2024"
        }`,
        {
          companyName: companyName,
          reportTitle: reportData.title || "Financial Report",
          reportSubtitle: reportData.subtitle,
          reportDate: new Date().toLocaleDateString("en-US", {
            year: "numeric",
            month: "long",
          }),
          // Enable cover page - header only on first page, content starts on page 2
          useHeaderPage: true,
        }
      );

      const handleCustomPDFGeneration = async () => {
        await generatePDF();
      };

      const handleSaveReport = () => {
        setIsSaveDialogOpen(true);
      };

      const handleSaveSuccess = (savedReport: SavedReport) => {
        setCurrentSavedReport({
          ...savedReport,
          blocks: reportData.blocks, // Ensure we keep the latest blocks
        });

        // Show a brief delay before redirecting to give feedback that the save was successful
        setTimeout(() => {
          if (savedReport.id) {
            // Redirect to the specific saved report URL
            router.push(`/finance-report/${savedReport.id}`);
          } else {
            // Fallback to general page if no ID
            router.push("/finance-report");
          }
        }, 500);
      };

      const handleCloseSaveDialog = () => {
        setIsSaveDialogOpen(false);
      };

      const handleSidebarToggle = () => {
        setIsSidebarVisible(!isSidebarVisible);
      };

      const handleCloseSidebar = () => {
        setIsSidebarVisible(false);
      };

      const handleCategorySelect = (category: string) => {
        console.log("[CategorySelect] Category clicked:", category, "Current state - sidebar:", isSidebarVisible, "modal:", isTablesModalOpen);
        
        // CRITICAL: ALWAYS open Tables & Financials modal when "tables" category is selected
        if (category === "tables") {
          console.log("[TablesModal] Opening FathomHQ modal - FORCING sidebar closed and modal open");
          // CRITICAL: Close sidebar FIRST, then open modal immediately
          setIsSidebarVisible(false);
          setSelectedCategory(""); // Clear category to prevent sidebar from showing
          setIsTablesModalOpen(true); // Open modal immediately
          console.log("[TablesModal] Modal state set to true");
          return;
        }
        
        // For all other categories, close modal if open and show sidebar
        if (isTablesModalOpen) {
          setIsTablesModalOpen(false);
        }
        
        if (selectedCategory === category && isSidebarVisible) {
          // If clicking the same category and sidebar is open, close it
          setIsSidebarVisible(false);
          setSelectedCategory("");
        } else {
          // Otherwise, set the category and open sidebar
          setSelectedCategory(category);
          setIsSidebarVisible(true);
        }
      };

      const handleAddBlock = (blockType: string, metricType?: string) => {
        const newBlock: any = {
          id: crypto.randomUUID(),
          type: blockType,
          position: 0, // Will be updated below
        };

        // Add specific properties based on block type
        if (blockType === "individualMetric") {
          newBlock.metricType = metricType || "revenue";
          newBlock.title = "";
          newBlock.description = "";
        } else if (blockType === "text") {
          newBlock.content = "Enter your text here...";
          newBlock.style = "paragraph";
        } else if (blockType === "executiveSummary") {
          newBlock.title = "Executive Summary";
          newBlock.description = "";
          newBlock.content = "";
        } else if (blockType === "futureOutlook") {
          newBlock.title = "Future Outlook";
          newBlock.description = "";
          newBlock.content = "";
        } else if (blockType === "banner") {
          newBlock.text = "Banner Text";
          newBlock.backgroundColor = "#3b82f6";
          newBlock.textColor = "#ffffff";
          newBlock.alignment = "center";
        } else if (blockType === "kpiProfitabilityChart") {
          newBlock.title = "Profitability KPI Chart";
          newBlock.description = "Profitability metrics chart visualization";
          newBlock.chartConfig = {
            chartType: "line",
            chartColor: "#22c55e",
            showLegend: true,
            showGrid: true,
            metricsToShow: [
              "revenue",
              "grossProfit",
              "operatingProfit",
              "grossProfitMargin",
              "operatingProfitMargin",
            ],
          };
        } else if (blockType === "kpiProfitabilityTable") {
          newBlock.title = "Profitability KPI Table";
          newBlock.description = "Profitability KPI cards and data table";
          newBlock.tableConfig = {
            showSummary: true,
            showTable: true,
            metricsToShow: [
              "revenue",
              "grossProfit",
              "operatingProfit",
              "grossProfitMargin",
              "operatingProfitMargin",
            ],
          };
        } else if (blockType === "kpiLiquidityChart") {
          newBlock.title = "Liquidity KPI Chart";
          newBlock.description = "Liquidity metrics chart visualization";
          newBlock.chartConfig = {
            chartType: "line",
            chartColor: "#3b82f6",
            showLegend: true,
            showGrid: true,
            metricsToShow: [
              "currentRatio",
              "quickRatio",
              "cashRatio",
              "workingCapital",
            ],
          };
        } else if (blockType === "kpiLiquidityTable") {
          newBlock.title = "Liquidity KPI Table";
          newBlock.description = "Liquidity KPI cards and data table";
          newBlock.tableConfig = {
            showSummary: true,
            showTable: true,
            metricsToShow: [
              "currentRatio",
              "quickRatio",
              "cashRatio",
              "workingCapital",
            ],
          };
        } else if (blockType === "kpiEfficiencyChart") {
          newBlock.title = "Efficiency KPI Chart";
          newBlock.description = "Efficiency metrics chart visualization";
          newBlock.chartConfig = {
            chartType: "line",
            chartColor: "#f59e0b",
            showLegend: true,
            showGrid: true,
            metricsToShow: [
              "assetTurnover",
              "inventoryTurnover",
              "receivablesTurnover",
              "payablesTurnover",
            ],
          };
        } else if (blockType === "kpiEfficiencyTable") {
          newBlock.title = "Efficiency KPI Table";
          newBlock.description = "Efficiency KPI cards and data table";
          newBlock.tableConfig = {
            showSummary: true,
            showTable: true,
            metricsToShow: [
              "assetTurnover",
              "inventoryTurnover",
              "receivablesTurnover",
              "payablesTurnover",
            ],
          };
        } else if (blockType === "glAccountChart") {
          newBlock.title = "GL Account Analysis";
          newBlock.description = "Compare GL account groups and trends over time";
          newBlock.chartConfig = {
            chartType: "line",
            chartColor: "#f59e0b", // Amber theme for GL Account Chart
            showLegend: true,
            showGrid: true,
            showSummary: true,
            groupsToShow: ["revenue", "cogs"],
            dateRange: {
              startMonth: "",
              endMonth: "",
            },
            groupsConfig: {
              revenue: {
                chartType: "line",
                color: "#3b82f6",
                category: "incomeStatement",
                enabled: true,
              },
              cogs: {
                chartType: "bar",
                color: "#ef4444",
                category: "incomeStatement",
                enabled: true,
              },
            },
          };
        } else if (blockType === "glAccountComparison") {
          newBlock.title = "GL Account Comparison";
          newBlock.comparisonMode = "previous";
          newBlock.accounts = [];
          newBlock.showValues = true;
          newBlock.showPercentages = true;
          newBlock.sortBy = "value";
          newBlock.sortOrder = "desc";
          newBlock.showGrid = true;
        } else if (blockType === "glRevenueVsExpensesChart") {
          newBlock.title = "Revenue vs Expenses Analysis";
          newBlock.description = "Compare revenue and expense trends over time";
          newBlock.chartConfig = {
            chartType: "line",
            chartColor: "#10b981", // Emerald theme
            showLegend: true,
            showGrid: true,
            showSummary: true,
            groupsToShow: ["revenue", "opex"],
            dateRange: {
              startMonth: "",
              endMonth: "",
            },
            groupsConfig: {
              revenue: {
                chartType: "line",
                color: "#10b981", // Emerald for revenue
                category: "incomeStatement",
                enabled: true,
              },
              opex: {
                chartType: "line",
                color: "#ef4444", // Red for expenses
                category: "incomeStatement",
                enabled: true,
              },
            },
          };
        } else if (blockType === "glExpensesAnalysis") {
          newBlock.title = "Expenses Analysis";
          newBlock.width = 98.67;
          newBlock.comparisonMode = "next";
          newBlock.accounts = [
            {
              id: "6000",
              color: "#3B82F6",
              label: "Expenses",
              enabled: true,
            },
            {
              id: "6650",
              color: "#10B981",
              label: "IT Expenses",
              enabled: true,
            },
            {
              id: "6100",
              color: "#F59E0B",
              label: "G&A Expenses",
              enabled: true,
            },
            {
              id: "6600",
              color: "#EF4444",
              label: "Facilities Related Expenses",
              enabled: true,
            },
            {
              id: "6400",
              color: "#06B6D4",
              label: "T&E Expenses",
              enabled: true,
            },
            {
              id: "6750",
              color: "#06B6D4",
              label: "Marketing Expenses",
              enabled: true,
            },
          ];
          newBlock.showGrid = true;
          newBlock.sortBy = "value";
          newBlock.sortOrder = "desc";
          newBlock.showValues = true;
          newBlock.showPercentages = true;
        }
        // Add more cases as needed for other block types

        // Insert at cursor position if available, otherwise at the end
        const insertPosition =
          lastClickPosition >= 0 ? lastClickPosition : blocksToUse.length;
        const updatedBlocks = [...blocksToUse];

        // Update positions for blocks after insertion point
        updatedBlocks.forEach((block, index) => {
          if (index >= insertPosition) {
            block.position = index + 1;
          }
        });

        // Set position for new block
        newBlock.position = insertPosition;

        // Insert the new block at the correct position
        updatedBlocks.splice(insertPosition, 0, newBlock);

        handleBlockUpdate(updatedBlocks);

        // Scroll to the newly added block after a short delay
        setTimeout(() => {
          const newBlockElement = reportContainerRef.current?.querySelector(
            `[data-block-id="${newBlock.id}"]`
          );
          if (newBlockElement) {
            newBlockElement.scrollIntoView({
              behavior: "smooth",
              block: "center",
              inline: "nearest",
            });
          }
        }, 100);

        // Reset click position after inserting
        setLastClickPosition(-1);
      };

      // If initial financial data is provided, format it properly for our component
      useEffect(() => {
        if (initialFinancialData) {
          const currentPeriodKey = getCurrentPeriodKey(selectedPeriod);
          const currentData = initialFinancialData[currentPeriodKey];
          console.log("financialdata", financialData);
          console.log("initialFinancialData", initialFinancialData);
          console.log("selectedPeriod", selectedPeriod);
          console.log("currentPeriodKey", currentPeriodKey);
          console.log("currentData", currentData);

          if (currentData) {
            const formattedData: FinancialData = {
              incomeStatement: currentData
                .filter((item) => item.statement === "income")
                .map((item) => ({
                  ...item,
                  // Ensure amount is a number
                  amount:
                    typeof item.amount === "string"
                      ? parseFloat(item.amount)
                      : item.amount,
                  // Normalize type for consistent filtering
                  type: standardizeFinancialType(item.type || ""),
                })),
              balanceSheet: currentData
                .filter((item) => item.statement === "balance")
                .map((item) => ({
                  ...item,
                  amount:
                    typeof item.amount === "string"
                      ? parseFloat(item.amount)
                      : item.amount,
                  type: standardizeFinancialType(item.type || ""),
                })),
              cashFlow: currentData
                .filter((item) => item.statement === "cashflow")
                .map((item) => ({
                  ...item,
                  amount:
                    typeof item.amount === "string"
                      ? parseFloat(item.amount)
                      : item.amount,
                  type: standardizeFinancialType(item.type || ""),
                })),
              period: {
                startDate: dateRange.startDate || "",
                endDate: dateRange.endDate || "",
                type: selectedPeriod.viewMode,
              },
            };

            setFinancialData(formattedData);
            updateReportDataWithCalculatedValues(formattedData);
            console.log("Using pre-loaded financial data for", currentPeriodKey);
          }
        }
      }, [initialFinancialData, selectedPeriod]);

      // Helper to get the current period key in the format stored in the data
      const getCurrentPeriodKey = (period: SelectedPeriod): string => {
        const monthNames = [
          "january",
          "february",
          "march",
          "april",
          "may",
          "june",
          "july",
          "august",
          "september",
          "october",
          "november",
          "december",
        ];

        // For quarterly view, use the first month of the quarter
        let month: string;
        if (period.viewMode === "quarterly") {
          const quarterStartMonths = {
            1: 0, // January (Q1)
            2: 3, // April (Q2)
            3: 6, // July (Q3)
            4: 9, // October (Q4)
          };
          month = monthNames[quarterStartMonths[period.activeQuarter]];
        } else {
          // For monthly view, use the selected month
          month = monthNames[parseInt(period.month) - 1];
        }

        return `${month}-${period.year}`;
      };

      // Function to update reportData with calculated financial values
      const updateReportDataWithCalculatedValues = React.useCallback(
        (data: FinancialData) => {
          if (!data) return;

          // Calculate metrics similar to MetricsSection
          const totalRevenue = data.incomeStatement
            .filter((item) => item.type === "revenue")
            .reduce((sum, item) => sum + item.amount, 0);

          const totalExpenses = data.incomeStatement
            .filter(
              (item) =>
                item.type === "expense" || item.type === "cost_of_goods_sold"
            )
            .reduce((sum, item) => sum + Math.abs(item.amount), 0);

          const netIncome = totalRevenue - totalExpenses;
          const profitMarginPercent =
            totalRevenue > 0
              ? ((netIncome / totalRevenue) * 100).toFixed(1)
              : "0.0";

          const totalAssets = data.balanceSheet
            .filter((item) => item.type === "asset")
            .reduce((sum, item) => sum + item.amount, 0);

          const roiPercent =
            totalAssets > 0 ? ((netIncome / totalAssets) * 100).toFixed(1) : "0.0";

          // Update only metrics blocks with calculated values
          // Executive Summary and KPI Results blocks will get their data from the financial data context
          const updatedBlocks = reportData.blocks.map((block) => {
            // Update metrics blocks
            if (block.type === "metrics") {
              return {
                ...block,
                metrics: {
                  ...block.metrics,
                  q4Revenue: `$${(totalRevenue / 1000).toFixed(0)}K`,
                  profitMargin: `${profitMarginPercent}%`,
                  roi: `${roiPercent}%`,
                },
              };
            }

            // For Executive Summary, KPI Results, Income Statement, Balance Sheet, and Cash Flow blocks,
            // we don't override their data. They will get their data from the financial data context
            // when the period changes, ensuring all blocks stay in sync.

            // Return unchanged block for other types
            return block;
          });

          handleBlockUpdate(updatedBlocks);
        },
        [reportData.blocks, handleBlockUpdate]
      );

      // Date period change handler using centralized utility with memoization
      const handlePeriodChange = React.useCallback(
        async (newPeriod: Partial<SelectedPeriod>) => {
          setDateError(null); // Clear any previous error

          // If we have pre-loaded financial data, use it instead of fetching
          if (initialFinancialData) {
            console.log("initialFinancialData 952", initialFinancialData);
            console.log("newPeriod 952", newPeriod);

            const updatedPeriod = {
              ...selectedPeriod,
              ...newPeriod,
            } as SelectedPeriod;
            console.log("updatedPeriod 952", updatedPeriod);
            const currentPeriodKey = getCurrentPeriodKey(updatedPeriod);
            console.log("currentPeriodKey 952", currentPeriodKey);
            const currentData = initialFinancialData[currentPeriodKey];
            console.log("currentData 952", currentData);

            if (currentData) {
              console.log("currentData 952", currentData);
              const formattedData: FinancialData = {
                incomeStatement: currentData
                  .filter((item) => item.statement === "income")
                  .map((item) => ({
                    ...item,
                    // Ensure amount is a number
                    amount:
                      typeof item.amount === "string"
                        ? parseFloat(item.amount)
                        : item.amount,
                    // Normalize type for consistent filtering
                    type: standardizeFinancialType(item.type || ""),
                  })),
                balanceSheet: currentData
                  .filter((item) => item.statement === "balance")
                  .map((item) => ({
                    ...item,
                    amount:
                      typeof item.amount === "string"
                        ? parseFloat(item.amount)
                        : item.amount,
                    type: standardizeFinancialType(item.type || ""),
                  })),
                cashFlow: currentData
                  .filter((item) => item.statement === "cashflow")
                  .map((item) => ({
                    ...item,
                    amount:
                      typeof item.amount === "string"
                        ? parseFloat(item.amount)
                        : item.amount,
                    type: standardizeFinancialType(item.type || ""),
                  })),
                period: {
                  startDate: dateRange.startDate || "",
                  endDate: dateRange.endDate || "",
                  type: updatedPeriod.viewMode,
                },
              };

              setFinancialData(formattedData);

              // Also update the context so all blocks get the new data
              if (setContextFinancialData) {
                setContextFinancialData(initialFinancialData);
              }

              console.log("formattedData 999", formattedData);
              setSelectedPeriod(updatedPeriod);
              console.log("updatedPeriod", updatedPeriod);
              updateReportDataWithCalculatedValues(formattedData);
              console.log(
                "Using pre-loaded financial data for period change to",
                currentPeriodKey
              );
              return;
            }
          }

          // Fall back to fetching data if not available in pre-loaded data
          await handlePeriodChangeUtil(
            newPeriod,
            selectedPeriod,
            (data: FinancialData, period: SelectedPeriod) => {
              setFinancialData(data);
              setSelectedPeriod(period);
              console.log("period", period);
              updateReportDataWithCalculatedValues(data);
            },
            (error: string) => {
              setDateError(error);
            },
            setIsLoadingFinancialData
          );
        },
        [
          selectedPeriod,
          updateReportDataWithCalculatedValues,
          initialFinancialData,
          dateRange,
        ]
      );

      // Handle scroll to detect when to stick sidebars to top
      React.useEffect(() => {
        const handleScroll = () => {
          const scrollThreshold = 180; // Same as our calculated offset
          setIsScrolled(window.scrollY > scrollThreshold);
        };

        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
      }, []);

      useEffect(() => {
        console.log("blocksToUse", blocksToUse);
        console.log("reportData.blocks", reportData.blocks);
      }, [blocksToUse, reportData.blocks]);

      // Skeleton loading component for better UX
      const LoadingSkeleton = React.memo(() => (
        <div className="space-y-6 animate-pulse">
          <div className="h-8 bg-secondary rounded w-3/4"></div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 bg-secondary rounded"></div>
            ))}
          </div>
          <div className="h-64 bg-secondary rounded"></div>
          <div className="h-32 bg-secondary rounded"></div>
        </div>
      ));

      useEffect(() => {
        console.log("daterange", dateRange);
      }, [dateRange]);

      useEffect(() => {
        console.log("reportData before saving", reportData);
      }, [isSaveDialogOpen]);

      return (
        <AnalysisFilterProvider>
          <div className="h-full flex flex-col">
            {/* Downloading Indicator */}
            <DownloadingIndicator isVisible={isGenerating} />

            {/* Fixed Sidebars */}
            {/* Mini Sidebar - Dynamic Position */}

            {loggedIn && (
              <div
                className="fixed  mt-10 left-0 bottom-0 z-30 w-16 bg-muted border-r border-border transition-all duration-200"
                style={{ top: isScrolled ? "0px" : "calc(100px + 80px)" }}
              >
                <MiniSidebar
                  onCategorySelect={handleCategorySelect}
                  isMainSidebarOpen={isSidebarVisible}
                  selectedCategory={selectedCategory}
                />
              </div>
            )}

            {/* Tables & Financials Modal - FathomHQ-style interface */}
            <TablesAndFinancialsModal
              isOpen={isTablesModalOpen}
              onClose={() => {
                console.log("[TablesModal] Closing modal");
                setIsTablesModalOpen(false);
                setIsSidebarVisible(false);
                setSelectedCategory("");
              }}
              onAddBlock={handleAddBlock}
              selectedPeriod={selectedPeriod}
            />

            {/* Main Sidebar - ONLY show if modal is NOT open */}
            {isSidebarVisible && !isTablesModalOpen && (
              <div
                className={selectedCategory === "tables" ? "fixed z-50 bg-white border-r border-gray-200 shadow-lg" : cn(
                  "fixed z-50 bg-white border-r border-gray-200 shadow-lg transition-all duration-200 left-16 w-80"
                )}
                style={{ 
                  top: 0,
                  bottom: 0,
                  height: '100vh',
                  ...(selectedCategory === "tables" ? { 
                    width: 'max(calc(100vw - 64px), 4000px)',
                    minWidth: '4000px',
                    maxWidth: 'none',
                    right: '0px',
                    left: '64px',
                    position: 'fixed',
                    overflow: 'hidden',
                    zIndex: 50
                  } : {})
                }}
              >
                <ReportSidebar
                  onAddBlock={handleAddBlock}
                  isOpen={isSidebarVisible}
                  onClose={handleCloseSidebar}
                  selectedCategory={selectedCategory}
                  selectedPeriod={selectedPeriod}
                />
              </div>
            )}

            {/* Content Area - Hide when modal is open */}
            {!isTablesModalOpen && (
              <div
                className="flex-1 overflow-auto relative"
                style={{ marginLeft: "64px" }}
              >
                {/* Main Content - Full Width */}
                <div className="flex-1 bg-secondary relative">
                  {isSidebarVisible && (
                    <div
                      className="absolute inset-0 bg-black bg-opacity-15 z-40"
                      onClick={handleCloseSidebar}
                    />
                  )}

                {/* Error State for Invalid Dates */}
                {dateError && (
                  <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 m-6 mb-0">
                    <div className="flex items-center">
                      <div className="w-4 h-4 text-red-500 mr-3">⚠</div>
                      <span className="text-red-700 font-medium">
                        Invalid Date Selection
                      </span>
                    </div>
                    <p className="text-red-600 dark:text-red-400 mt-2">
                      {dateError}
                    </p>
                  </div>
                )}

                {/* Loading State for Financial Data */}
                {isLoadingFinancialData && (
                  <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4 m-6 mb-0">
                    <div className="flex items-center">
                      <div className="w-4 h-4 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mr-3"></div>
                      <span className="text-blue-700 font-medium">
                        Loading financial data...
                      </span>
                    </div>
                  </div>
                )}

                {/* Report Content - Full Width */}
                <div className="p-6">
                  <div
                    ref={reportRef}
                    className="report-container bg-card rounded-lg shadow-lg border border-border space-y-8 w-full"
                    style={{
                      fontSize: "18px", // Base font size increase
                      padding: "20mm", // A4 document margins
                      minHeight: "calc(100vh - 200px)", // Ensure it takes good height
                    }}
                  >
                    <div ref={reportContainerRef}>
                      {/* Title Section - keeping this outside the editable canvas */}
                      <ReportTitleSection
                        permissions={permissions}
                        loggedIn={loggedIn}
                        reportData={reportData}
                        onContentChange={handleContentChange}
                        selectedPeriod={selectedPeriod}
                        onPeriodChange={handlePeriodChange}
                        preloadedFinancialData={initialFinancialData}
                        dateRange={dateRange}
                      />

                      <Separator className="my-8" />

                      {/* Freeform Block Editor - replaces all section components */}
                      <BlockEditor
                        permissions={permissions}
                        loggedIn={loggedIn}
                        blocks={blocksToUse}
                        onChange={handleBlockUpdate}
                        reportData={reportData}
                        onContentChange={
                          handleContentChange as (
                            field: string,
                            value: string
                          ) => void
                        }
                        onTableDataChange={handleTableDataChange}
                        onTableHeaderChange={handleTableHeaderChange}
                        financialData={financialData}
                        chartData={chartData}
                        selectedPeriod={selectedPeriod}
                        onSetClickPosition={setLastClickPosition}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
            )}

            {/* Save Report Dialog */}
            <SaveReportDialog
              isOpen={isSaveDialogOpen}
              onClose={handleCloseSaveDialog}
              onSaveSuccess={handleSaveSuccess}
              blocks={reportData.blocks}
              reportConfig={{
                title: reportData.title,
                subtitle: reportData.subtitle,
                description: reportData.executiveSummary,
                header: (reportData as any).headerSettings,
              }}
              periodConfig={selectedPeriod}
              userId={userId}
              existingReport={currentSavedReport}
              isUpdating={!isNewReport && currentSavedReport !== null}
            />

            {/* Debug: Show what blocks are being passed to save dialog */}
            {isSaveDialogOpen && (
              <div className="fixed top-4 right-4 bg-yellow-100 border border-yellow-400 p-4 rounded-lg z-50 max-w-md">
                <h3 className="font-bold text-yellow-800 dark:text-yellow-300">
                  Debug: Blocks being saved
                </h3>
                <p className="text-sm text-yellow-700">
                  Total blocks: {reportData.blocks.length}
                </p>
                <p className="text-sm text-yellow-700">
                  First block type: {reportData.blocks[0]?.type}
                </p>
                <p className="text-sm text-yellow-700">
                  Has executiveSummary items:{" "}
                  {reportData.blocks.find((b) => b.type === "executiveSummary")
                    ?.items?.length || 0}
                </p>
                <p className="text-sm text-yellow-700">
                  Has kpiResults items:{" "}
                  {reportData.blocks.find((b) => b.type === "kpiResults")?.items
                    ?.length || 0}
                </p>
                <p className="text-sm text-yellow-700">
                  Has incomeStatement financialData:{" "}
                  {reportData.blocks.find((b) => b.type === "incomeStatement")
                    ?.financialData?.length || 0}
                </p>
                <p className="text-sm text-yellow-700">
                  Has balanceSheet financialData:{" "}
                  {reportData.blocks.find((b) => b.type === "balanceSheet")
                    ?.financialData?.length || 0}
                </p>
                <p className="text-sm text-yellow-700">
                  Has cashFlow financialData:{" "}
                  {reportData.blocks.find((b) => b.type === "cashFlow")
                    ?.financialData?.length || 0}
                </p>
              </div>
            )}
          </div>
        </AnalysisFilterProvider>
      );
    }
