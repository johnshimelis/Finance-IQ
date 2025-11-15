"use client";

import React, { useEffect, useState, useRef } from "react";
import { createClient } from "@/utils/supabase/client";
import {
  Send,
  Bot,
  User,
  Loader2,
  Copy,
  Check,
  FileText,
  RotateCcw,
  Edit2,
  Menu,
  Square,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeedbackButton } from "@/components/ui/feedback-button";
import jsPDF from "jspdf";
import ChatSidebar from "./ChatSidebar";
import { copyToClipboard, getClipboardErrorMessage } from "@/utils/clipboard";
import BlurryFeature from "@/app/components/blurryFeature";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";
import { useMobileViewport } from "@/hooks/use-mobile-viewport";
interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date | string;
  // functionCalls?: any[]; // Chart and dashboard function calls - DISABLED
}

interface FinancialContext {
  companyName: string;
  dateRange: string;
  financialData: any;
  kpis: any[];
  insights: string[];
}

interface ChatSession {
  id: string;
  user_id: string;
  session_name: string;
  messages: Message[];
  created_at: string;
  updated_at: string;
  last_message_at: string;
  instance_id?: string; // NetSuite instance UUID
}

// Table component with feedback button
function TableWithFeedback({
  headerCells,
  dataRows,
  tableId,
}: {
  headerCells: string[];
  dataRows: string[][];
  tableId: string;
}) {
  return (
    <div className="my-6 mb-8 relative group w-full max-w-full">
      <div className="overflow-x-auto rounded-lg shadow-md border border-border bg-white w-full max-w-full">
        <table className="w-full divide-y divide-gray-300" style={{ minWidth: '100%' }}>
          <thead className="bg-gray-100 dark:bg-gray-800">
            <tr>
              {headerCells.map((header, index) => (
                <th
                  key={index}
                  className="px-3 py-3 text-left text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider border-b-2 border-gray-300 dark:border-gray-600 whitespace-nowrap"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {dataRows.map((row, rowIndex) => {
              const bgClass =
                rowIndex % 2 === 0
                  ? "bg-white hover:bg-blue-50 dark:bg-blue-900/20"
                  : "bg-muted hover:bg-blue-50 dark:bg-blue-900/20";

              return (
                <tr
                  key={rowIndex}
                  className={`${bgClass} transition-colors duration-150`}
                >
                  {row.map((cell, cellIndex) => {
                    let formattedCell = cell;
                    if (cell.match(/^\$[\d,.-]+$/)) {
                      const isNegative = cell.includes("-");
                      const colorClass = isNegative
                        ? "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20"
                        : "text-[#0074C7] bg-[#0074C7]/10";
                      formattedCell = `<span class="font-mono font-semibold ${colorClass} px-2 py-1 rounded">${cell}</span>`;
                    } else if (cell.match(/^[\d.-]+%$/)) {
                      const isNegative = cell.includes("-");
                      const colorClass = isNegative
                        ? "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20"
                        : "text-[#0074C7] bg-[#0074C7]/10";
                      formattedCell = `<span class="font-mono font-semibold ${colorClass} px-2 py-1 rounded">${cell}</span>`;
                    } else if (
                      [
                        "Bank",
                        "Income",
                        "AcctRec",
                        "OthCurrAsset",
                        "OthCurrLiab",
                      ].includes(cell)
                    ) {
                      const badgeColors = {
                        Bank: "bg-[#0074C7]/10 text-[#0074C7]",
                        Income: "bg-[#0074C7]/10 text-[#0074C7]",
                        AcctRec: "bg-[#FFC615]/20 text-[#FFC615]",
                        OthCurrAsset: "bg-[#59C1E8]/20 text-[#081D40]",
                        OthCurrLiab: "bg-[#FFC615]/20 text-[#FFC615]",
                      };
                      const colorClass =
                        badgeColors[cell as keyof typeof badgeColors] ||
                        "bg-secondary text-foreground";
                      formattedCell = `<span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${colorClass}">${cell}</span>`;
                    } else {
                      formattedCell = `<span class="text-gray-700 font-medium">${cell}</span>`;
                    }

                    return (
                      <td
                        key={cellIndex}
                        className="px-3 py-3 text-sm whitespace-nowrap"
                      >
                        <div
                          dangerouslySetInnerHTML={{ __html: formattedCell }}
                        />
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <FeedbackButton
          feedbackType="component"
          targetId={tableId}
          targetName="Data Table"
          variant="ghost"
          size="sm"
          iconOnly
          className="h-6 w-6 p-0 text-xs hover:bg-blue-50 dark:bg-blue-900/20 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:text-blue-400 dark:hover:text-blue-400 transition-colors"
        />
      </div>
    </div>
  );
}

// Advanced markdown formatter with table support for Gemini AI
function FormattedMessage({
  content,
  messageId,
  // functionCalls, // DISABLED - Chart rendering
  isDemoMode,
  onRecommendationClick,
}: // renderCharts = true, // DISABLED - Chart rendering
// userQuery, // DISABLED - Chart rendering
// availableMonths, // DISABLED - Chart rendering
// financialData, // DISABLED - Chart rendering
{
  content: string;
  messageId?: string;
  // functionCalls?: any[]; // DISABLED - Chart rendering
  isDemoMode?: boolean;
  onRecommendationClick?: (question: string) => void;
  // renderCharts?: boolean; // DISABLED - Chart rendering
  // userQuery?: string; // DISABLED - Chart rendering
  // availableMonths?: string[]; // DISABLED - Chart rendering
  // financialData?: any; // DISABLED - Chart rendering
}) {
  // CHART RENDERING LOGIC DISABLED - Simplified chatbot mode
  // All chart detection and rendering code has been commented out

  const parseMarkdown = (
    text: string
  ): {
    html: string;
    tables: Array<{
      headerCells: string[];
      dataRows: string[][];
      tableId: string;
    }>;
  } => {
    let html = text;
    const tables: Array<{
      headerCells: string[];
      dataRows: string[][];
      tableId: string;
    }> = [];

    // Convert markdown tables to HTML tables
    html = html.replace(
      /(\|[^\n]*\|(?:\n\|[^\n]*\|)*)/gm,
      (match, table, offset) => {
        const lines = match.trim().split("\n");
        if (lines.length < 2) return match;

        // Parse header
        const headerCells = lines[0]
          .split("|")
          .map((cell) => cell.trim())
          .filter((cell) => cell);

        // Skip separator line (---|---) if it exists
        let dataStartIndex = 1;
        if (lines[1] && lines[1].match(/^\|?[\s\-:]*\|[\s\-:]*\|/)) {
          dataStartIndex = 2;
        }

        // Parse data rows
        const dataRows = lines
          .slice(dataStartIndex)
          .map((line) =>
            line
              .split("|")
              .map((cell) => cell.trim())
              .filter((cell) => cell)
          )
          .filter((row) => row.length > 0);

        if (headerCells.length === 0 || dataRows.length === 0) return match;

        // Generate unique table ID
        const tableId = `table_${Date.now()}_${Math.random()
          .toString(36)
          .substr(2, 9)}`;

        // Store table data (for backwards compatibility)
        tables.push({ headerCells, dataRows, tableId });

        // Convert to HTML table
        const headerRow = `<thead><tr>${headerCells
          .map(
            (cell) =>
              `<th class="px-4 py-3 text-left text-sm font-semibold text-foreground bg-muted border-b border-border">${cell}</th>`
          )
          .join("")}</tr></thead>`;
        const bodyRows = dataRows
          .map(
            (row) =>
              `<tr class="border-b border-border hover:bg-muted/50">${row
                .map(
                  (cell) =>
                    `<td class="px-4 py-3 text-sm text-foreground">${cell}</td>`
                )
                .join("")}</tr>`
          )
          .join("");

        return `<div class="my-6 overflow-x-auto rounded-lg border border-border bg-background w-full max-w-full"><table class="w-full border-collapse min-w-full">${headerRow}<tbody>${bodyRows}</tbody></table></div>`;
      }
    );

    // Convert headers
    html = html.replace(
      /^### (.+)$/gm,
      '<div class="text-lg font-semibold mt-6 mb-3 text-foreground">$1</div>'
    );
    html = html.replace(
      /^## (.+)$/gm,
      '<div class="text-xl font-semibold mt-8 mb-4 text-foreground">$1</div>'
    );
    html = html.replace(
      /^# (.+)$/gm,
      '<div class="text-2xl font-bold mt-8 mb-4 text-foreground">$1</div>'
    );

    // Style recommendations header specially
    html = html.replace(
      /\*\*(💡 What would you like to explore next\?)\*\*/g,
      '<div class="recommendations-header">$1</div>'
    );

    // Convert bold text
    html = html.replace(
      /\*\*([^*]+)\*\*/g,
      '<strong class="font-semibold text-[#0074C7] bg-[#0074C7]/10 px-1 py-0.5 rounded">$1</strong>'
    );

    // Convert horizontal rules (but hide the one before recommendations)
    // First, mark the separator before recommendations as invisible
    html = html.replace(
      /^---$\n*(?=.*💡 What would you like to explore next)/gm,
      '<hr class="recommendations-separator"/>'
    );
    // Then convert remaining horizontal rules normally
    html = html.replace(
      /^---$/gm,
      '<hr class="my-6 border-t border-gray-300 dark:border-gray-600"/>'
    );
    html = html.replace(
      /^___$/gm,
      '<hr class="my-6 border-t border-gray-300 dark:border-gray-600"/>'
    );
    html = html.replace(
      /^\*\*\*$/gm,
      '<hr class="my-6 border-t border-gray-300 dark:border-gray-600"/>'
    );

    // Handle chart placeholders - remove them since charts are rendered at the end
    html = html.replace(/CHART_PLACEHOLDER/g, "");

    // Detect recommendations section for special handling
    const recommendationsSectionMatch = html.match(/\*\*💡 What would you like to explore next\?\*\*/i);
    const hasRecommendationsSection = !!recommendationsSectionMatch;

    // Handle bullet points
    const lines = html.split("\n");
    let processedLines: string[] = [];
    let inList = false;
    let inRecommendations = false;

    lines.forEach((line, index) => {
      // Check if we've entered the recommendations section
      if (line.includes('💡 What would you like to explore next?')) {
        inRecommendations = true;
      }

      if (line.match(/^[\s]*[•\-\*] /)) {
        const leadingSpaces = line.match(/^(\s*)/)?.[1]?.length || 0;
        const content = line.replace(/^[\s]*[•\-\*] /, "");
        const indentLevel = Math.floor(leadingSpaces / 2);

        // Special handling for recommendation items
        if (inRecommendations && indentLevel === 0) {
          processedLines.push(
            `<div class="recommendation-item" data-question="${content.replace(/"/g, '&quot;')}">${content}</div>`
          );
        } else {
          // Regular bullet points
          if (indentLevel === 0) {
            processedLines.push(
              `<div class="mb-3 text-foreground leading-relaxed flex items-start"><span class="inline-block w-2 h-2 bg-[#0074C7] rounded-full mr-3 mt-2 flex-shrink-0"></span><span>${content}</span></div>`
            );
          } else if (indentLevel === 1) {
            processedLines.push(
              `<div class="mb-2 text-foreground leading-relaxed flex items-start ml-6"><span class="inline-block w-1.5 h-1.5 bg-gray-400 rounded-full mr-3 mt-2.5 flex-shrink-0"></span><span>${content}</span></div>`
            );
          } else {
            processedLines.push(
              `<div class="mb-2 text-muted-foreground leading-relaxed flex items-start ml-12"><span class="inline-block w-1 h-1 bg-gray-300 rounded-full mr-3 mt-3 flex-shrink-0"></span><span>${content}</span></div>`
            );
          }
        }
        inList = true;
      } else {
        if (inList) {
          processedLines.push('<div class="mb-4"></div>');
          inList = false;
        }
        processedLines.push(line);
      }
    });

    html = processedLines.join("\n");

    // Convert line breaks
    html = html.replace(
      /\n\n/g,
      '</div><div class="mb-4 text-foreground leading-relaxed">'
    );
    html = html.replace(/\n/g, "<br/>");

    // Ensure proper div wrapping
    if (!html.startsWith("<div") && !html.startsWith("<table")) {
      html =
        '<div class="mb-4 text-foreground leading-relaxed">' + html + "</div>";
    }

    if (
      html.includes('<div class="mb-4 text-foreground leading-relaxed">') &&
      !html.endsWith("</div>")
    ) {
      html += "</div>";
    }

    return { html, tables };
  };

  // CHART DETECTION LOGIC DISABLED - Simplified chatbot mode
  // All chart detection and selection logic has been commented out
  // The chatbot now only renders text and tables

  /*
  // ⛔ During streaming, we don't render any charts/dashboards at all.
  if (!renderCharts) {
    const { html, tables } = parseMarkdown(content);
    return (
      <div className="formatted-content w-full max-w-full overflow-hidden">
        <div className="w-full max-w-full overflow-x-hidden" dangerouslySetInnerHTML={{ __html: html }} />
        {tables.map((table, index) => (
          <TableWithFeedback
            key={index}
            headerCells={table.headerCells}
            dataRows={table.dataRows}
            tableId={table.tableId}
          />
        ))}
      </div>
    );
  }

  // ===== LLM-Based Component Selection =====
  // 🔍 TEMPORARY DEBUG: Check if functionCalls reach the component
  console.log("🔍 FormattedMessage received functionCalls:", functionCalls);
  console.log(
    "🔍 FormattedMessage functionCalls length:",
    functionCalls?.length
  );

  // Extract component selection from LLM function calls
  const componentSelection = functionCalls?.find(
    (call) => call.functionName === "select_chart_components"
  )?.response;

  // Extract chart and dashboard requests from function calls AND smart content detection
  const functionChartRequests = functionCalls
    ? extractChartRequests(functionCalls).map(chart => ({
        ...chart,
        data: financialData, // <-- NEW: Add financial data to function chart requests
      }))
    : [];
  const functionDashboardRequests = functionCalls
    ? extractDashboardRequests(functionCalls).map(dashboard => ({
        ...dashboard,
        data: financialData, // <-- NEW: Add financial data to function dashboard requests
      }))
    : [];

  // Extract period information from function calls
  const extractedPeriod = functionCalls?.find(
    (call) => call.functionName === "extract_period_info"
  )?.args;

  // 🔍 DEBUG LOGGING - Component Selection Analysis

  // Smart detection: analyze content to determine if charts should be shown
  const detectedCharts = detectChartsFromContent(content).map(chart => ({
    ...chart,
    data: financialData, // <-- NEW: Add financial data to detected charts
  }));


  // Memoize chart requests to prevent them from being cleared during streaming
  const [stableChartRequests, setStableChartRequests] = React.useState<any[]>(
    []
  );
  const [stableDashboardRequests, setStableDashboardRequests] = React.useState<
    any[]
  >([]);

  // Update stable requests when new ones are available
  React.useEffect(() => {


    if (functionChartRequests.length > 0) {
      console.log("✅ Updating stable chart requests");
      setStableChartRequests(functionChartRequests);
    }
    if (functionDashboardRequests.length > 0) {
      console.log("✅ Updating stable dashboard requests");
      setStableDashboardRequests(functionDashboardRequests);
    }
    console.groupEnd();
  }, [functionChartRequests.length, functionDashboardRequests.length]);

  // Additional check: Don't show charts for very short responses or greetings
  const isShortResponse = content.length < 150;
  const isGreetingResponse =
    /^(hello|hi|hey|good morning|good afternoon|good evening)/i.test(
      content.trim()
    );

  // LLM-Based Component Selection Logic
  const processLLMComponentSelection = () => {
    console.group("🎯 LLM Component Selection Processing");
    console.log("🔍 Component selection available:", !!componentSelection);
    console.log("📊 Component selection charts:", componentSelection?.charts);
    console.log(
      "📈 Component selection dashboards:",
      componentSelection?.dashboards
    );

    // If LLM provided component selection, use it exclusively
    if (componentSelection?.charts || componentSelection?.dashboards) {
      console.log("✅ Using LLM component selection path");
      console.log("🎯 Raw LLM component selection:", componentSelection);

      // Convert LLM component selection to chart requests
      const llmChartRequests = (componentSelection.charts || []).map(
        (selection: any) => {
          const chartRequest = {
            chartType: selection.componentId,
            metrics: [], // Will be populated by ChartFactory
            chartConfig: {
              customTitle: `${selection.componentId
                .replace(/_/g, " ")
                .replace(/\b\w/g, (l: string) => l.toUpperCase())} Analysis`,
              chartStyle: "line" as const,
              showTrends: true,
            },
            context: selection.reasoning,
            priority: selection.priority,
            data: financialData, // <-- NEW: Add financial data to chart request
          };
          console.log(
            `📊 Converting LLM chart selection:`,
            selection,
            "→",
            chartRequest
          );
          return chartRequest;
        }
      );

      // Convert LLM dashboard selection to dashboard requests
      const llmDashboardRequests = (componentSelection.dashboards || []).map(
        (selection: any) => {
          const dashboardRequest = {
            kpiGroups: [selection.componentId.replace("_dashboard", "")], // Extract KPI group from dashboard ID
            layout: "grid" as const,
            focus: selection.reasoning,
            priority: selection.priority,
            data: financialData, // <-- NEW: Add financial data to dashboard request
          };
          console.log(
            `📈 Converting LLM dashboard selection:`,
            selection,
            "→",
            dashboardRequest
          );
          return dashboardRequest;
        }
      );

      console.log("✅ Final LLM chart requests:", llmChartRequests);
      console.log("✅ Final LLM dashboard requests:", llmDashboardRequests);
      console.groupEnd();

      return {
        charts: llmChartRequests,
        dashboards: llmDashboardRequests,
      };
    }

    // Fallback: Use existing function calls and smart detection if no LLM selection
    console.log(
      "⚠️ Using fallback component selection (function calls + smart detection)"
    );
    console.log("📊 Function chart requests:", functionChartRequests);
    console.log("📈 Function dashboard requests:", functionDashboardRequests);
    console.log("🔍 Detected charts:", detectedCharts);

    let allChartRequests = [...functionChartRequests];
    let allDashboardRequests = [...functionDashboardRequests];

    // Only add detected charts if it's not a short greeting
    if (!isShortResponse && !isGreetingResponse) {
      console.log("📝 Adding detected charts (not short/greeting)");
      detectedCharts.forEach((detectedChart) => {
        const exists = allChartRequests.some(
          (existing) => existing.chartType === detectedChart.chartType
        );
        if (!exists) {
          console.log("✅ Adding detected chart:", detectedChart);
          allChartRequests.push(detectedChart);
        } else {
          console.log("⏭️ Skipping duplicate detected chart:", detectedChart);
        }
      });
    } else {
      console.log("⏭️ Skipping detected charts (short response or greeting)");
    }

    console.log("✅ Final fallback chart requests:", allChartRequests);
    console.log("✅ Final fallback dashboard requests:", allDashboardRequests);
    console.groupEnd();

    return {
      charts: allChartRequests,
      dashboards: allDashboardRequests,
    };
  };

  const { charts: allChartRequests, dashboards: allDashboardRequests } =
    processLLMComponentSelection();

  // 🔍 DEBUG LOGGING - Final Selection Logic
  console.group("🎯 Final Component Selection Logic");
  console.log("📊 Stable chart requests:", stableChartRequests);
  console.log("📈 Stable dashboard requests:", stableDashboardRequests);
  console.log("🆕 All chart requests (from LLM/fallback):", allChartRequests);
  console.log(
    "🆕 All dashboard requests (from LLM/fallback):",
    allDashboardRequests
  );
  console.log("🔍 Stable vs Dynamic decision logic:");
  console.log("  - stableChartRequests.length:", stableChartRequests.length);
  console.log("  - allChartRequests.length:", allChartRequests.length);
  console.log(
    "  - stableDashboardRequests.length:",
    stableDashboardRequests.length
  );
  console.log("  - allDashboardRequests.length:", allDashboardRequests.length);

  const chartRequests =
    stableChartRequests.length > 0 ? stableChartRequests : allChartRequests;
  const dashboardRequests =
    stableDashboardRequests.length > 0
      ? stableDashboardRequests
      : allDashboardRequests;

  console.log("✅ FINAL chart requests to render:", chartRequests);
  console.log("✅ FINAL dashboard requests to render:", dashboardRequests);
  console.log(
    "🎯 Selection method used:",
    stableChartRequests.length > 0
      ? "STABLE (old data)"
      : stableDashboardRequests.length > 0
      ? "STABLE (old data)"
      : "DYNAMIC (new data)"
  );
  console.groupEnd();

  const demoMode = isDemoMode || false;

  // Legacy debug logging (keeping for compatibility)
  // console.log(
  //   "CFO Chat Message - chartRequests:",
  //   chartRequests.length,
  //   chartRequests
  // );
  // console.log(
  //   "CFO Chat Message - dashboardRequests:",
  //   dashboardRequests.length,
  //   dashboardRequests
  // );
  // console.log("CFO Chat Message - functionCalls:", functionCalls);
  console.log("CFO Chat Message - content length:", content.length);

  // CHART RENDERING FUNCTION DISABLED - Simplified chatbot mode
  // const renderContentWithCharts = () => {
  //   console.group("🎨 Chart Rendering Logic");
  //   console.log("📊 Chart requests to render:", chartRequests);
  //   console.log("📈 Dashboard requests to render:", dashboardRequests);
  //   console.log(
  //     "📝 Total charts + dashboards:",
  //     chartRequests.length + dashboardRequests.length
  //   );

  //   if (chartRequests.length === 0 && dashboardRequests.length === 0) {
  //     console.log("⏭️ No charts/dashboards to render - showing text only");
  //     console.groupEnd();
  //     const { html, tables } = parseMarkdown(content);
  //     return (
  //       <div>
  //         <div dangerouslySetInnerHTML={{ __html: html }} />
  //         {tables.map((table, index) => (
  //           <TableWithFeedback
  //             key={index}
  //             headerCells={table.headerCells}
  //             dataRows={table.dataRows}
  //             tableId={table.tableId}
  //           />
  //         ))}
  //       </div>
  //     );
  //   }

  //   console.log("✅ Proceeding with chart/dashboard rendering");
  //   console.groupEnd();

  // SIMPLIFIED RENDERING - Text only, no charts
  const renderContentWithCharts = () => {
    const { html, tables } = parseMarkdown(content);
    return (
      <div>
        <div dangerouslySetInnerHTML={{ __html: html }} />
        {tables.map((table, index) => (
          <TableWithFeedback
            key={index}
            headerCells={table.headerCells}
            dataRows={table.dataRows}
            tableId={table.tableId}
          />
        ))}
      </div>
    );
  };
  */

  // COMMENTED OUT - Original chart rendering logic
  /*

    // 🚀 PLACEMENT INDICATOR APPROACH: Parse LLM placement markers for natural component flow
    const createContentSections = () => {
      console.group("🎯 Placement Indicator Content Sections");
      console.log("📝 Text content length:", content.length);
      console.log("📊 LLM-selected charts:", chartRequests.length);
      console.log("📈 LLM-selected dashboards:", dashboardRequests.length);

      const sections: Array<
        | { type: "text"; content: string }
        | { type: "chart"; chartRequest: ChartRequest }
        | { type: "dashboard"; dashboardRequest: DashboardRequest }
      > = [];

      // Check if content contains placement markers
      const componentMarkerRegex = /\[component:\s*'([^']+)'\]/g;
      const hasMarkers = componentMarkerRegex.test(content);

      if (hasMarkers) {
        console.log("✅ Found component placement markers in content");

        // Split content by component markers
        const parts = content.split(componentMarkerRegex);
        console.log("📝 Content parts:", parts.length);

        for (let i = 0; i < parts.length; i++) {
          if (i % 2 === 0) {
            // Even indices are text content
            const textContent = parts[i].trim();
            if (textContent) {
              sections.push({ type: "text", content: textContent });
            }
          } else {
            // Odd indices are component IDs
            const componentId = parts[i].trim();
            console.log(`🔍 Looking for component: ${componentId}`);

            // Find matching chart
            const matchingChart = chartRequests.find(
              (chart: any) => chart.chartType === componentId
            );
            if (matchingChart) {
              console.log(
                `✅ Found matching chart: ${matchingChart.chartType}`
              );
              sections.push({ type: "chart", chartRequest: matchingChart });
              continue;
            }

            // Find matching dashboard (convert component ID to kpiGroups format)
            const dashboardKpiGroup = componentId.replace("_dashboard", "");
            const matchingDashboard = dashboardRequests.find((dashboard: any) =>
              dashboard.kpiGroups.includes(dashboardKpiGroup)
            );
            if (matchingDashboard) {
              console.log(
                `✅ Found matching dashboard: ${matchingDashboard.kpiGroups}`
              );
              sections.push({
                type: "dashboard",
                dashboardRequest: matchingDashboard,
              });
              continue;
            }

            console.warn(`⚠️ No matching component found for: ${componentId}`);
          }
        }
      } else {
        console.log("⚠️ No placement markers found, using fallback approach");

        // Fallback: Use the hybrid approach without markers
        const paragraphs = content.split(/\n\n+/);
        let chartIndex = 0;
        let dashboardIndex = 0;

        paragraphs.forEach((paragraph, index) => {
          sections.push({ type: "text", content: paragraph });

          if (chartIndex < chartRequests.length) {
            const chart = chartRequests[chartIndex];
            console.log(
              `✅ Adding chart ${chartIndex + 1}: ${chart.chartType}`
            );
            sections.push({ type: "chart", chartRequest: chart });
            chartIndex++;
          }

          if (dashboardIndex < dashboardRequests.length) {
            const dashboard = dashboardRequests[dashboardIndex];
            console.log(
              `✅ Adding dashboard ${dashboardIndex + 1}: ${
                dashboard.kpiGroups
              }`
            );
            sections.push({ type: "dashboard", dashboardRequest: dashboard });
            dashboardIndex++;
          }
        });

        // Add any remaining components at the end
        while (chartIndex < chartRequests.length) {
          const chart = chartRequests[chartIndex];
          console.log(
            `✅ Adding remaining chart ${chartIndex + 1}: ${chart.chartType}`
          );
          sections.push({ type: "chart", chartRequest: chart });
          chartIndex++;
        }

        while (dashboardIndex < dashboardRequests.length) {
          const dashboard = dashboardRequests[dashboardIndex];
          console.log(
            `✅ Adding remaining dashboard ${dashboardIndex + 1}: ${
              dashboard.kpiGroups
            }`
          );
          sections.push({ type: "dashboard", dashboardRequest: dashboard });
          dashboardIndex++;
        }
      }

      console.log("🎯 Total sections created:", sections.length);
      console.groupEnd();

      return sections;
    };

    const sections = createContentSections();

    // Filter out sections that would render as null (unsupported chart/dashboard types)
    const validSections = sections.filter((section) => {
      if (section.type === "text") return true;
      if (section.type === "chart") {
        // Test if chart can be created without errors
        try {
          const chart = ChartFactory.createChart(
            section.chartRequest,
            demoMode
          );
          return chart !== null;
        } catch (error) {
          console.warn(
            `Skipping unsupported chart type: ${section.chartRequest.chartType}`
          );
          return false;
        }
      }
      if (section.type === "dashboard") {
        // Test if dashboard can be created without errors
        try {
          const dashboard = ChartFactory.createDashboard(
            section.dashboardRequest,
            demoMode
          );
          return dashboard !== null;
        } catch (error) {
          console.warn(
            `Skipping unsupported dashboard type: ${section.dashboardRequest.kpiGroups}`
          );
          return false;
        }
      }
      return true;
    });

    return (
      <div className="space-y-4 w-full max-w-full overflow-hidden">
        {validSections.map((section, index) => (
          <div key={index} className="w-full">
            {section.type === "text" ? (
              <div className="w-full overflow-x-auto">
                <div className="min-w-full">
                  {(() => {
                    const { html, tables } = parseMarkdown(section.content);
                    return (
                      <>
                        <div dangerouslySetInnerHTML={{ __html: html }} />
                        {tables.map((table, tableIndex) => (
                          <TableWithFeedback
                            key={tableIndex}
                            headerCells={table.headerCells}
                            dataRows={table.dataRows}
                            tableId={table.tableId}
                          />
                        ))}
                      </>
                    );
                  })()}
                </div>
              </div>
            ) : section.type === "chart" ? (
              <div className="my-4 w-full">
                {(() => {
             
                
                  try {
                    const chart = ChartFactory.createChart(
                      section.chartRequest,
                      demoMode,
                      userQuery,
                      availableMonths,
                      extractedPeriod
                    );
                    return chart;
                  } catch (error) {
                    return (
                      <div className="text-red-500">
                        Chart creation failed:{" "}
                        {error instanceof Error ? error.message : String(error)}
                      </div>
                    );
                  }
                })()}
              </div>
            ) : section.type === "dashboard" ? (
              <div className="my-4 w-full">
                {(() => {
                 ;

                  try {
                    const dashboard = ChartFactory.createDashboard(
                      section.dashboardRequest,
                      demoMode
                    );
                   
                    return dashboard;
                  } catch (error) {
                   
                    return (
                      <div className="text-red-500">
                        Dashboard creation failed:{" "}
                        {error instanceof Error ? error.message : String(error)}
                      </div>
                    );
                  }
                })()}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    );
  };

  // return (
  //   <div className="formatted-content w-full max-w-full overflow-hidden">
  //     {renderContentWithCharts()}
  //   </div>
  // );
  */

  // SIMPLIFIED RENDERING - Text only, no charts, natural markdown tables
  const { html } = parseMarkdown(content);

  // Add click handlers to recommendation items after render
  React.useEffect(() => {
    const recommendationItems = document.querySelectorAll('.recommendation-item');
    
    const handleClick = (e: Event) => {
      const target = e.currentTarget as HTMLElement;
      const question = target.dataset.question;
      if (question && onRecommendationClick) {
        onRecommendationClick(question);
      }
    };

    recommendationItems.forEach(item => {
      item.addEventListener('click', handleClick);
    });

    // Cleanup
    return () => {
      recommendationItems.forEach(item => {
        item.removeEventListener('click', handleClick);
      });
    };
  }, [content, onRecommendationClick]);

  // Render all content naturally including markdown tables
  return (
    <div className="formatted-content w-full max-w-full overflow-hidden">
      <div className="w-full max-w-full overflow-x-hidden" dangerouslySetInnerHTML={{ __html: html }} />
      <style jsx>{`
        .recommendations-separator {
          border: none;
          margin: 0;
          padding: 0;
          height: 0;
          opacity: 0;
          visibility: hidden;
        }

        .recommendations-header {
          font-size: 1rem;
          font-weight: 600;
          color: #0074C7;
          margin-top: 2rem;
          margin-bottom: 0.75rem;
          padding-bottom: 0.5rem;
          border-bottom: 2px solid #0074C7;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }

        :global(.dark) .recommendations-header {
          color: #60A5FA;
          border-bottom-color: #60A5FA;
        }




        
        .recommendation-item {
          padding: 0.75rem 1rem;
          margin: 0.5rem 0;
          background: #F9FAFB;
          border-left: 3px solid #0074C7;
          border-radius: 0.5rem;
          cursor: pointer;
          transition: all 0.2s ease;
          font-size: 0.9rem;
          color: #374151;
          position: relative;
        }
        
        .recommendation-item::before {
          content: '→';
          position: absolute;
          right: 1rem;
          opacity: 0;
          transition: opacity 0.2s ease, transform 0.2s ease;
          color: #0074C7;
          font-weight: bold;
        }

        .recommendation-item:hover::before {
          opacity: 1;
          transform: translateX(4px);
        }

        .recommendation-item:hover {
          background: #EFF6FF;
          border-left-color: #081D40;
          transform: translateX(4px);
          box-shadow: 0 2px 8px rgba(0, 116, 199, 0.1);
        }

        .recommendation-item:active {
          transform: translateX(2px);
        }

        :global(.dark) .recommendation-item {
          background: rgba(59, 130, 246, 0.1);
          color: #E5E7EB;
          border-left-color: #60A5FA;
        }

        :global(.dark) .recommendation-item:hover {
          background: rgba(59, 130, 246, 0.2);
        }

        :global(.dark) .recommendation-item::before {
          color: #60A5FA;
        }
      `}</style>
    </div>
  );
}

export default function CFOChatbot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamingAbortRef = useRef<boolean>(false);
  const [streamingMessage, setStreamingMessage] = useState("");
  const [financialContext, setFinancialContext] =
    useState<FinancialContext | null>(null);
  const [isLoadingContext, setIsLoadingContext] = useState(true);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null);

  // Session management state
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isNewSession, setIsNewSession] = useState(false); // Track if this is a new unsaved session
  const [isInitialLoading, setIsInitialLoading] = useState(true); // Loading when component first mounts
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{
    title: string;
    message: string;
    onConfirm: () => void;
    onCancel?: () => void;
  } | null>(null);

  // Mobile viewport handling
  const { isMobile, isKeyboardOpen, safeAreaInsets } = useMobileViewport();

  // Mobile sidebar state
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Chat history refresh trigger
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatMessagesRef = useRef<HTMLDivElement>(null);

  // Track if user is at bottom of chat (for smart auto-scroll)
  const [isUserAtBottom, setIsUserAtBottom] = useState(true);

  // Get NetSuite instance context
  const {
    selectedInstance,
    loading: instanceLoading,
    instances,
  } = useNetSuiteInstance();

  // Note: Chatbot no longer uses UI filters from Analysis page
  // Filters are detected from user query text instead

  // Chatbot now detects filters from query text, not from UI

  // Debug: Log the actual selectedInstance object
  console.log("🔍 CFO Chatbot - selectedInstance object:", selectedInstance);
  console.log("🔍 CFO Chatbot - selectedInstance.id:", selectedInstance?.id);
  console.log("🔍 CFO Chatbot - instances available:", instances?.length);

  // Additional debugging for localStorage
  const storedInstanceId = localStorage.getItem("selectedNetSuiteInstanceId");
  console.log(
    "🔍 CFO Chatbot - storedInstanceId from localStorage:",
    storedInstanceId
  );

  // Check if we're in demo mode
  const isDemoMode = selectedInstance?.id === "demo-instance";

  // Custom confirmation dialog
  const showConfirmation = (
    title: string,
    message: string,
    onConfirm: () => void,
    onCancel?: () => void
  ) => {
    setConfirmDialog({ title, message, onConfirm, onCancel });
    setShowConfirmDialog(true);
  };

  const hideConfirmation = () => {
    setShowConfirmDialog(false);
    setConfirmDialog(null);
  };

  const handleConfirm = () => {
    if (confirmDialog?.onConfirm) {
      confirmDialog.onConfirm();
    }
    hideConfirmation();
  };

  const handleCancel = () => {
    if (confirmDialog?.onCancel) {
      confirmDialog.onCancel();
    }
    hideConfirmation();
  };

  // Check if user is at bottom of chat
  const checkIfUserAtBottom = () => {
    if (!chatMessagesRef.current) return true;
    
    const { scrollTop, scrollHeight, clientHeight } = chatMessagesRef.current;
    const threshold = 50; // Small threshold - easy to scroll away
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
    
    return distanceFromBottom < threshold;
  };

  // Handle scroll events to track user position
  const handleScroll = () => {
    setIsUserAtBottom(checkIfUserAtBottom());
  };

  // Smart auto-scroll: Only scroll when COMPLETE messages are added, not during streaming
  // This prevents fighting with user when they try to scroll up
  useEffect(() => {
    if (isUserAtBottom && !isStreaming) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isUserAtBottom, isStreaming]);

  // Monitor selectedInstance changes - clear messages and start new session
  useEffect(() => {
    if (selectedInstance) {
      console.log("🔄 [CFO Chatbot] Selected instance changed:", {
        id: selectedInstance.id,
        instanceLoading,
        totalInstances: instances?.length,
      });

      // Clear current messages and session
      setMessages([]);
      setCurrentSessionId(null);
      setIsNewSession(true);

      // Add welcome message for the new instance
      if (financialContext) {
        const welcomeMessage: Message = {
          id: `welcome-${Date.now()}`,
          role: "assistant",
          content: `Hi! I'm Finley, your AI-powered CFO assistant. I can help you analyze financial data, create forecasts, and answer questions about your company's performance. What would you like to know?`,
          timestamp: new Date(),
        };
        setMessages([welcomeMessage]);
      }
    } else {
      console.warn("⚠️ [CFO Chatbot] No instance selected");
    }
  }, [selectedInstance?.id]); // Only trigger on instance ID change

  // Handle mobile keyboard open/close
  useEffect(() => {
    if (isMobile && isKeyboardOpen && isUserAtBottom) {
      // Scroll to bottom when keyboard opens on mobile (only if user was at bottom)
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 300); // Small delay to allow keyboard animation
    }
  }, [isMobile, isKeyboardOpen, isUserAtBottom]);

  // Handle mobile sidebar close on session select
  const handleSelectSession = (session: ChatSession) => {
    // Convert timestamp strings back to Date objects
    const messagesWithDates = session.messages.map((message) => ({
      ...message,
      timestamp: new Date(message.timestamp),
    }));
    
    // Filter out old introduction messages that contain instance ID and "synced financial data"
    const filteredMessages = messagesWithDates.filter((message) => {
      // Remove messages that match the old introduction pattern
      if (message.role === "assistant") {
        const content = message.content.toLowerCase();
        // Check for old pattern: "AI CFO advisor for" + instance ID + "synced financial data"
        if (
          content.includes("ai cfo advisor for") &&
          content.includes("synced financial data") &&
          content.includes("ask me anything about your finances")
        ) {
          return false; // Filter out this message
        }
      }
      return true; // Keep all other messages
    });
    
    // Ensure the welcome message is always present at the beginning
    const welcomeMessageText = `Hi! I'm Finley, your AI-powered CFO assistant. I can help you analyze financial data, create forecasts, and answer questions about your company's performance. What would you like to know?`;
    
    // Check if welcome message already exists at the start
    const hasWelcomeMessage = filteredMessages.length > 0 && 
      filteredMessages[0].role === "assistant" && 
      filteredMessages[0].content.includes("Finley") &&
      filteredMessages[0].content.includes("AI-powered CFO assistant");
    
    // If welcome message is not present, prepend it
    if (!hasWelcomeMessage) {
      const welcomeMessage: Message = {
        id: `welcome-${Date.now()}`,
        role: "assistant",
        content: welcomeMessageText,
        timestamp: new Date(),
      };
      setMessages([welcomeMessage, ...filteredMessages]);
    } else {
      setMessages(filteredMessages);
    }
    
    setCurrentSessionId(session.id);
    setIsNewSession(false); // This is an existing session
    if (isMobile) {
      setIsMobileSidebarOpen(false);
    }
  };

  // Handle mobile sidebar close on new session
  const handleNewSession = () => {
    setMessages([]);
    setCurrentSessionId(null);
    setIsNewSession(true); // Mark as new unsaved session

    // Add welcome message for new session - but don't save yet
    const welcomeMessage: Message = {
      id: `welcome-${Date.now()}`,
      role: "assistant",
      content: `Hi! I'm Finley, your AI-powered CFO assistant. I can help you analyze financial data, create forecasts, and answer questions about your company's performance. What would you like to know?`,
      timestamp: new Date(),
    };
    setMessages([welcomeMessage]);

    if (isMobile) {
      setIsMobileSidebarOpen(false);
    }
  };

  // Copy message content to clipboard
  const handleCopyToClipboard = async (content: string, messageId: string) => {
    try {
      const plainText = content
        .replace(/<[^>]*>/g, "")
        .replace(/&nbsp;/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .trim();

      const success = await copyToClipboard(plainText);
      if (success) {
        setCopiedMessageId(messageId);
        setTimeout(() => setCopiedMessageId(null), 2000);
      } else {
        console.error("Failed to copy message:", getClipboardErrorMessage());
      }
    } catch (err) {
      console.error("Failed to copy message:", err);
    }
  };

  // Handle recommendation click - auto-fill input field
  const handleRecommendationClick = (question: string) => {
    setInput(question);
    // Optionally scroll to input field
    setTimeout(() => {
      const inputElement = document.querySelector('textarea[placeholder*="Ask Finley"]') as HTMLTextAreaElement;
      if (inputElement) {
        inputElement.focus();
        inputElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 100);
  };

  const retryMessage = async (messageId: string) => {
    try {
      // Find the assistant message to retry
      const messageIndex = messages.findIndex((m) => m.id === messageId);
      if (messageIndex === -1) return;

      // Find the corresponding user message (should be the one before the assistant message)
      const userMessageIndex = messageIndex - 1;
      if (userMessageIndex < 0 || messages[userMessageIndex].role !== "user")
        return;

      const userMessage = messages[userMessageIndex];

      // Remove the assistant message and everything after it
      const messagesUpToUser = messages.slice(0, messageIndex);
      setMessages(messagesUpToUser);

      // Set loading state and re-send the user message
      setIsLoading(true);
      
      // User wants to see the retry response - scroll to bottom
      setIsUserAtBottom(true);

      // Re-send the request with the conversation history up to the user message
      const conversationHistory = messagesUpToUser.slice(0, -1); // Exclude the user message we're retrying

      // EXACT SAME LOGIC AS sendMessage function
      const response = await fetch("/api/cfo-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage.content,
          conversationHistory: conversationHistory,
          instanceId: selectedInstance?.id,
        }),
      });

      const data = await response.json();

      if (data.success) {
        if (!data.response || !data.response.trim()) {
          console.warn("⚠️ [CFO Chatbot] Retry response rejected: empty response");
          throw new Error(
            "Received empty response from CFO. Please try again."
          );
        }

        await simulateStreaming(data.response, data.functionCalls);
      } else {
        if (response.status === 429) {
          const retryAfter = data.retryAfter || 60;
          console.warn("⚠️ [CFO Chatbot] Retry rate limit triggered:", {
            retryAfter,
            data,
          });
          throw new Error(
            `Rate limit exceeded. Please wait ${retryAfter} seconds before trying again.`
          );
        }
        if (response.status === 401) {
          console.error("❌ [CFO Chatbot] Retry Gemini authentication error:", data);
          throw new Error(
            "Gemini API key is invalid or missing. Please check your configuration."
          );
        }
        console.error("❌ [CFO Chatbot] Retry API failure:", data);
        throw new Error(data.error || "Failed to get response");
      }
    } catch (error) {
      console.error("❌ [CFO Chatbot] Error retrying message:", {
        message: (error as any)?.message,
        name: (error as any)?.name,
        stack: (error as any)?.stack,
      });
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content:
          "I apologize, but I encountered an error processing your request. Please try again.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const editUserMessage = (messageId: string, content: string) => {
    setEditingMessageId(messageId);
    setEditingContent(content);
  };

  const saveEditedMessage = async () => {
    if (!editingMessageId || !editingContent.trim()) return;

    try {
      // Find the message being edited
      const messageIndex = messages.findIndex((m) => m.id === editingMessageId);
      if (messageIndex === -1) return;

      // Update the message content and remove everything after it
      const updatedMessages = messages.slice(0, messageIndex + 1);
      updatedMessages[messageIndex] = {
        ...updatedMessages[messageIndex],
        content: editingContent.trim(),
      };

      setMessages(updatedMessages);
      setEditingMessageId(null);
      setEditingContent("");

      // If there's content to process, send it to AI
      if (editingContent.trim()) {
        setIsLoading(true);
        
        // User wants to see the edited response - scroll to bottom
        setIsUserAtBottom(true);

        // Get conversation history up to the edited message (excluding it)
        const conversationHistory = updatedMessages.slice(0, -1);

        const response = await fetch("/api/cfo-chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            message: editingContent.trim(),
            conversationHistory: conversationHistory,
            instanceId: selectedInstance?.id,
          }),
        });

        const data = await response.json();
        console.log("📨 [CFO Chatbot] Edited message response:", {
          success: data?.success,
          status: response.status,
          responseLength: data?.response?.trim().length || 0,
          hasErrorMessage: Boolean(data?.error),
          errorCode: data?.code,
        });

        if (data.success) {
          if (!data.response || !data.response.trim()) {
            console.warn("⚠️ [CFO Chatbot] Edited response rejected: empty response");
            throw new Error(
              "Received empty response from CFO. Please try again."
            );
          }

          await simulateStreaming(data.response, data.functionCalls);
        } else {
          if (response.status === 429) {
            const retryAfter = data.retryAfter || 60;
            console.warn("⚠️ [CFO Chatbot] Edited response rate limit:", {
              retryAfter,
              data,
            });
            throw new Error(
              `Rate limit exceeded. Please wait ${retryAfter} seconds before trying again.`
            );
          }
          if (response.status === 401) {
            console.error("❌ [CFO Chatbot] Edited response Gemini authentication error:", data);
            throw new Error(
              "Gemini API key is invalid or missing. Please check your configuration."
            );
          }
          console.error("❌ [CFO Chatbot] Edited response API failure:", data);
          throw new Error(data.error || "Failed to get response");
        }
      }
    } catch (error) {
      console.error("❌ [CFO Chatbot] Error editing message:", {
        message: (error as any)?.message,
        name: (error as any)?.name,
        stack: (error as any)?.stack,
      });
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content:
          "I apologize, but I encountered an error processing your request. Please try again.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const cancelEdit = () => {
    setEditingMessageId(null);
    setEditingContent("");
  };

  // Auto-save functionality - only save if session exists or user has sent a message
  const autoSaveSession = async () => {
    try {
      console.log("💾 [CFO Chatbot] autoSaveSession triggered:", {
        messagesCount: messages.length,
        isNewSession,
        currentSessionId,
        hasUserMessages: messages.some((m) => m.role === "user"),
        instanceId: selectedInstance?.id,
      });

      if (messages.length === 0) {
        console.log("⏭️ [CFO Chatbot] No messages to save");
        return;
      }

      // Don't auto-save new sessions until user sends a message
      if (isNewSession && !messages.some((m) => m.role === "user")) {
        console.log(
          "⏭️ [CFO Chatbot] New session without user messages - skipping save"
        );
        return;
      }

      if (currentSessionId) {
        // Update existing session
        console.log(
          "🔄 [CFO Chatbot] Updating existing session:",
          currentSessionId
        );
        if ((window as any).chatSidebarMethods) {
          await (window as any).chatSidebarMethods.updateSession(
            currentSessionId,
            messages
          );
          console.log("✅ [CFO Chatbot] Session updated successfully");
          // Trigger sidebar refresh
          setRefreshTrigger((prev) => prev + 1);
        } else {
          console.warn("⚠️ [CFO Chatbot] chatSidebarMethods not available");
        }
      } else {
        // Create new session only when user has sent a message
        if (
          messages.some((m) => m.role === "user") &&
          (window as any).chatSidebarMethods
        ) {
          console.log(
            "🆕 [CFO Chatbot] Creating new session with instance:",
            selectedInstance?.id
          );
          const newSessionId = await (
            window as any
          ).chatSidebarMethods.createNewSession(messages);
          if (newSessionId) {
            console.log("✅ [CFO Chatbot] New session created:", newSessionId);
            setCurrentSessionId(newSessionId);
            setIsNewSession(false); // No longer a new unsaved session
            // Trigger sidebar refresh
            setRefreshTrigger((prev) => prev + 1);
          } else {
            console.error("❌ [CFO Chatbot] Failed to create new session");
          }
        } else {
          console.log(
            "⏭️ [CFO Chatbot] Conditions not met for creating new session"
          );
        }
      }
    } catch (error) {
      console.error("❌ [CFO Chatbot] Error auto-saving session:", error);
    }
  };

  // Auto-save when messages change (with debounce)
  useEffect(() => {
    const timer = setTimeout(() => {
      autoSaveSession();
    }, 1000); // Save 1 second after last message

    return () => clearTimeout(timer);
  }, [messages, isNewSession]);

  // Export entire chat conversation to PDF with formatting
  const exportChatToPDF = () => {
    try {
      if (messages.length === 0) {
        alert("No chat messages to export.");
        return;
      }

      const pdf = new jsPDF();
      let yPosition = 20;

      // Add title
      pdf.setFontSize(16);
      pdf.setFont("helvetica", "bold");
      pdf.text("CFO Chat Conversation", 20, yPosition);
      yPosition += 10;

      pdf.setFontSize(10);
      pdf.setFont("helvetica", "normal");
      pdf.text(
        `Generated on: ${new Date().toLocaleDateString()}`,
        20,
        yPosition
      );
      yPosition += 10;
      pdf.text(`Total Messages: ${messages.length}`, 20, yPosition);
      yPosition += 20;

      // Add each message
      messages.forEach((message, index) => {
        // Check if we need a new page
        if (yPosition > 250) {
          pdf.addPage();
          yPosition = 20;
        }

        // Add message header
        pdf.setFontSize(12);
        pdf.setFont("helvetica", "bold");
        const role = message.role === "user" ? "You" : "CFO Assistant";
        pdf.text(`${role}:`, 20, yPosition);
        yPosition += 8;

        // Add message content
        pdf.setFontSize(10);
        pdf.setFont("helvetica", "normal");
        const cleanContent = message.content
          .replace(/<[^>]*>/g, "")
          .replace(/\*\*/g, "");
        const lines = pdf.splitTextToSize(cleanContent, 170);
        pdf.text(lines, 20, yPosition);
        yPosition += lines.length * 5 + 10;

        // Add separator line
        if (index < messages.length - 1) {
          if (yPosition > 270) {
            pdf.addPage();
            yPosition = 20;
          }
          pdf.line(20, yPosition, 190, yPosition);
          yPosition += 10;
        }
      });

      // Save the PDF
      const fileName = `cfo-chat-conversation-${
        new Date().toISOString().split("T")[0]
      }.pdf`;
      pdf.save(fileName);
    } catch (err) {
      console.error("Failed to generate PDF:", err);
      alert("Failed to generate PDF. Please try again.");
    }
  };

  // Helper function to clean text for display (removes placement markers)
  const cleanTextForDisplay = (text: string) => {
    return text.replace(/\[component:\s*'[^']+'\]/g, "").trim();
  };

  // Enhanced streaming effect function
  const simulateStreaming = async (text: string, functionCalls?: any[]) => {
    setIsStreaming(true);
    setStreamingMessage("");
    streamingAbortRef.current = false;

    const cleanedText = cleanTextForDisplay(text)
      .replace(/### /g, "\n### ")
      .replace(/## /g, "\n## ")
      .replace(/# /g, "\n# ")
      .replace(/\*\*/g, "**")
      .replace(/- \*\*/g, "\n• **")
      .replace(/\d+\. \*\*/g, (match) => "\n" + match)
      .replace(/(\n### [^\n]+)/g, "\n$1\n")
      .replace(/(\n## [^\n]+)/g, "\n$1\n")
      .replace(/\n#+\s*\n/g, "\n\n")
      .replace(/^#+\s*$/gm, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    const words = cleanedText.split(" ");
    const totalWords = words.length;

    let accumulatedText = "";
    
    for (let i = 0; i < words.length; i++) {
      // Check if streaming was aborted
      if (streamingAbortRef.current) {
        // Save partial message if streaming was stopped
        if (accumulatedText.trim()) {
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: accumulatedText,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, assistantMessage]);
        }
        setStreamingMessage("");
        setIsStreaming(false);
        return;
      }

      let delay = totalWords > 200 ? 20 : 30;

      if (
        words[i].endsWith(".") ||
        words[i].endsWith("!") ||
        words[i].endsWith("?")
      ) {
        delay = totalWords > 200 ? 100 : 150;
      } else if (words[i].endsWith(",") || words[i].endsWith(";")) {
        delay = totalWords > 200 ? 50 : 80;
      } else if (words[i].length > 8) {
        delay = totalWords > 200 ? 35 : 50;
      }

      await new Promise((resolve) => setTimeout(resolve, delay));
      
      // Check again after delay
      if (streamingAbortRef.current) {
        if (accumulatedText.trim()) {
          const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: accumulatedText,
            timestamp: new Date(),
          };
          setMessages((prev) => [...prev, assistantMessage]);
        }
        setStreamingMessage("");
        setIsStreaming(false);
        return;
      }

      accumulatedText += (i === 0 ? "" : " ") + words[i];
      setStreamingMessage(accumulatedText);

      if (i % 50 === 0 && i > 0) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    }

    // Check one final time before completing
    if (streamingAbortRef.current) {
      setStreamingMessage("");
      setIsStreaming(false);
      return;
    }

    await new Promise((resolve) => setTimeout(resolve, 200));

    setIsStreaming(false);

    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: "assistant",
      content: text, // Use original text with placement markers for parsing
      timestamp: new Date(),
      // functionCalls: functionCalls || undefined, // DISABLED - Chart rendering
    };
    setMessages((prev) => [...prev, assistantMessage]);
    setStreamingMessage("");
  };

  // Load financial context on component mount and when selectedInstance changes
  useEffect(() => {
    loadFinancialContext();
  }, [selectedInstance?.id]);

  const loadFinancialContext = async () => {
    try {
      setIsLoadingContext(true);
      setIsInitialLoading(true);

      const supabase = createClient();
      const { data: sessionData } = await supabase.auth.getSession();

      if (sessionData.session) {
        const currentUserId = sessionData.session.user.id;

        const instanceId = selectedInstance?.id;

        const response = await fetch(
          `/api/financial-data?userId=${currentUserId}${
            instanceId ? `&instanceId=${instanceId}` : ""
          }`
        );
        const financeData = await response.json();

        console.log("financeData at line 1384", financeData);

        if (financeData.success && financeData.data) {
          const context: FinancialContext = {
            companyName: financeData.data.company_name || "Your Company",
            dateRange: `${financeData.data.start_date} to ${financeData.data.end_date}`,
            financialData: financeData.data.financial_data,
            kpis: [],
            insights: [],
          };

          setFinancialContext(context);

          // Start with a new session (unsaved)
          setIsNewSession(true);
          const welcomeMessage: Message = {
            id: Date.now().toString(),
            role: "assistant",
            content: `Hi! I'm Finley, your AI-powered CFO assistant. I can help you analyze financial data, create forecasts, and answer questions about your company's performance. What would you like to know?`,
            timestamp: new Date(),
          };
          setMessages([welcomeMessage]);
        }
      }
    } catch (error) {
      console.error("Error loading financial context:", error);
    } finally {
      setIsLoadingContext(false);
      // Add a small delay to show the loading state
      setTimeout(() => {
        setIsInitialLoading(false);
      }, 500);
    }
  };

  // TEST FUNCTION - Shows all blocks without API call
  // const testBlocks = () => {
  //   const testMessage: Message = {
  //     id: Date.now().toString(),
  //     role: "assistant",
  //     content: "Here are all available dashboard blocks:",
  //     timestamp: new Date(),
  //     functionCalls: [
  //       // KPI Tables
  //       { functionName: "generate_chart", args: { chartType: "kpi_profitability_table", customTitle: "Profitability KPIs Table" }},
  //       { functionName: "generate_chart", args: { chartType: "kpi_liquidity_table", customTitle: "Liquidity KPIs Table" }},
  //       { functionName: "generate_chart", args: { chartType: "kpi_efficiency_table", customTitle: "Efficiency KPIs Table" }},
  //       { functionName: "generate_chart", args: { chartType: "kpi_results", customTitle: "KPI Results" }},
  //       // KPI Charts
  //       { functionName: "generate_chart", args: { chartType: "profitability", customTitle: "Profitability Chart" }},
  //       { functionName: "generate_chart", args: { chartType: "liquidity", customTitle: "Liquidity Chart" }},
  //       { functionName: "generate_chart", args: { chartType: "efficiency", customTitle: "Efficiency Chart" }},
  //       // Financial Charts
  //       { functionName: "generate_chart", args: { chartType: "revenue", customTitle: "Revenue Chart" }},
  //       { functionName: "generate_chart", args: { chartType: "cogs", customTitle: "COGS Chart" }},
  //       { functionName: "generate_chart", args: { chartType: "expenses", customTitle: "Expenses Chart" }},
  //       { functionName: "generate_chart", args: { chartType: "profitability_graph", customTitle: "Profitability Graph" }},
  //       // Financial Statements
  //       { functionName: "generate_chart", args: { chartType: "income_statement", customTitle: "Income Statement" }},
  //       { functionName: "generate_chart", args: { chartType: "balance_sheet_statement", customTitle: "Balance Sheet" }},
  //       { functionName: "generate_chart", args: { chartType: "cash_flow_statement", customTitle: "Cash Flow Statement" }},
  //       // KPI Cards
  //       { functionName: "generate_chart", args: { chartType: "total_revenue_card", customTitle: "Total Revenue" }},
  //       { functionName: "generate_chart", args: { chartType: "gross_profit_margin_card", customTitle: "Gross Profit Margin" }},
  //       { functionName: "generate_chart", args: { chartType: "cash_on_hand_card", customTitle: "Cash on Hand" }},
  //       // Other Blocks
  //       { functionName: "generate_chart", args: { chartType: "metrics_group", customTitle: "Metrics Group" }},
  //       { functionName: "generate_chart", args: { chartType: "quarterly_table", customTitle: "Quarterly Table" }},
  //       { functionName: "generate_chart", args: { chartType: "gl_account_chart", customTitle: "GL Account Chart" }},
  //     ]
  //   };
  //   setMessages((prev) => [...prev, testMessage]);
  // };

  const stopGeneration = () => {
    // Cancel fetch request if it exists
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    
    // Stop streaming
    streamingAbortRef.current = true;
    setIsStreaming(false);
    setIsLoading(false);
    
    // Save partial streaming message if it exists
    if (streamingMessage.trim()) {
      const partialMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: streamingMessage,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, partialMessage]);
      setStreamingMessage("");
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading || isStreaming) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);
    
    // Reset abort flags
    streamingAbortRef.current = false;
    abortControllerRef.current = new AbortController();
    
    // When user sends a message, they want to see the response - scroll to bottom
    setIsUserAtBottom(true);

    try {
      // Get instance ID with fallback - use netsuite_company as the instance ID
      let instanceId = selectedInstance?.id;

      console.log("🔍 CFO Chatbot - Final instanceId:", instanceId);
      console.log(
        "🔍 CFO Chatbot - Sending message (no UI filters):",
        input.substring(0, 100)
      );

      const response = await fetch("/api/cfo-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: input,
          conversationHistory: messages,
          instanceId: selectedInstance?.id,
        }),
        signal: abortControllerRef.current.signal,
      });

      const data = await response.json();

      // Check if request was aborted
      if (abortControllerRef.current?.signal.aborted) {
        return;
      }

      if (data.success) {
        if (!data.response || !data.response.trim()) {
          console.warn("⚠️ [CFO Chatbot] Rejecting response: empty response");
          throw new Error(
            "Received empty response from CFO. Please try again."
          );
        }

        await simulateStreaming(data.response, data.functionCalls);
      } else {
        if (response.status === 429) {
          const retryAfter = data.retryAfter || 60;
          console.warn("⚠️ [CFO Chatbot] Rate limit triggered:", {
            retryAfter,
            data,
          });
          throw new Error(
            `Rate limit exceeded. Please wait ${retryAfter} seconds before trying again.`
          );
        }
        if (response.status === 401) {
          console.error("❌ [CFO Chatbot] Gemini authentication error:", data);
          throw new Error(
            "Gemini API key is invalid or missing. Please check your configuration."
          );
        }
        console.error("❌ [CFO Chatbot] API returned failure:", data);
        throw new Error(data.error || "Failed to get response");
      }
    } catch (error: any) {
      // Don't show error if request was aborted
      if (error.name === 'AbortError' || abortControllerRef.current?.signal.aborted) {
        setIsLoading(false);
        return;
      }

      console.error("❌ [CFO Chatbot] Error sending message:", {
        message: error?.message,
        name: error?.name,
        stack: error?.stack,
      });
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content:
          "I apologize, but I encountered an error processing your request. Please try again.",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (isLoadingContext || isInitialLoading) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-[#0074C7]" />
          <div className="text-sm text-muted-foreground">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex">
      <BlurryFeature
        message="AI CFO Advisor Coming Soon"
        subMessage={
          <>
            This feature is currently under construction. When ready, it will
            include:
            <ul className="list-disc pl-4 space-y-1">
              <li className="flex items-start">
                <span className="mr-2">📊</span>
                <span>Real-time financial insights and analysis</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">💬</span>
                <span>
                  Natural language queries about your business metrics
                </span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">📈</span>
                <span>Custom report generation and visualization</span>
              </li>
              <li className="flex items-start">
                <span className="mr-2">🔔</span>
                <span>Proactive alerts and recommendations</span>
              </li>
            </ul>
          </>
        }
        className={isDemoMode ? "hidden" : ""}
      >
        <div className="h-full flex">
          {/* Main Chat Area */}
          <div className="flex-1 chat-container flex flex-col h-full overflow-hidden">
            {/* Header */}
            <div className="flex-shrink-0 flex items-center justify-between px-6 pt-4 pb-4  border-gray-50 mobile-chat-header">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[#0074C7]/10 rounded-lg">
                  <Bot className="h-5 w-5 text-[#0074C7]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-medium text-foreground">
                    Finley AI CFO
                    </h2>
                    <FeedbackButton
                      feedbackType="component"
                      targetId="cfo-chatbot"
                      targetName="AI CFO advisor bot"
                      variant="outline"
                      size="sm"
                      iconOnly
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-xs text-muted-foreground">
                    Your intelligent financial analytics assistant
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {/* Desktop Controls */}
                <div className="hidden md:flex items-center gap-2">
                  <div className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                  </div>
                  {/* {isNewSession && (
                    <div className="text-xs text-[#FFC615] bg-[#FFC615]/10 px-2.5 py-1 rounded-full border border-[#FFC615]/20">
                      Unsaved
                    </div>
                  )} */}
                  {/* {messages.length > 0 && (
                    <Button
                      onClick={exportChatToPDF}
                      variant="outline"
                      size="sm"
                      className="h-7 px-2.5 text-muted-foreground hover:text-foreground hover:bg-muted border-gray-100 transition-all duration-200"
                    >
                      <FileText className="h-3 w-3 mr-1" />
                      <span className="text-xs">Export PDF</span>
                    </Button>
                  )} */}
                </div>
                {/* Mobile Menu Button */}
                {isMobile && (
                  <Button
                    onClick={() => setIsMobileSidebarOpen(true)}
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
                  >
                    <Menu className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>

            {/* Messages */}
            <div 
              ref={chatMessagesRef}
              onScroll={handleScroll}
              className="chat-messages-area px-4 sm:px-6 space-y-4 sm:space-y-6 flex-1 overflow-y-auto overflow-x-hidden"
            >
              {messages.map((message, index) => {
                // Find the corresponding user query for assistant messages
                const getUserQuery = (messageIndex: number) => {
                  if (messages[messageIndex].role === "assistant") {
                    // Look backwards to find the most recent user message
                    for (let i = messageIndex - 1; i >= 0; i--) {
                      if (messages[i].role === "user") {
                        return messages[i].content;
                      }
                    }
                  }
                  return undefined;
                };

                const userQuery = getUserQuery(index);
                // Check if this is the welcome message (first message and contains Finley introduction)
                const isWelcomeMessage = index === 0 && 
                  message.role === "assistant" && 
                  message.content.includes("Finley") &&
                  message.content.includes("AI-powered CFO assistant");

                return (
                  <>
                    <div
                      key={message.id}
                      className={`group flex ${
                        message.role === "user" ? "justify-end" : "justify-start"
                      }`}
                      onMouseEnter={() => setHoveredMessageId(message.id)}
                      onMouseLeave={() => setHoveredMessageId(null)}
                    >
                    <div
                      className={`flex items-start gap-2 sm:gap-3 max-w-[95%] sm:max-w-[90%] md:max-w-[85%] w-full ${
                        message.role === "user"
                          ? "flex-row-reverse"
                          : "flex-row"
                      }`}
                    >
                      <div
                        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                          message.role === "user"
                            ? "bg-[#222324] text-white"
                            : "bg-secondary dark:bg-gray-600 text-muted-foreground"
                        }`}
                      >
                        {message.role === "user" ? (
                          <User className="h-6 w-6" />
                        ) : (
                          <Bot className="h-6 w-6" />
                        )}
                      </div>

                      <div className="flex flex-col gap-2 flex-1 min-w-0">
                        <div
                          className={`rounded-2xl px-4 py-3 relative transition-all duration-200 w-full max-w-full overflow-hidden ${
                            message.role === "user"
                              ? "bg-[#222222] text-white"
                              : "bg-muted text-foreground border border-gray-100 dark:border-gray-600 hover:border-border dark:hover:border-gray-500 hover:bg-secondary/70 dark:hover:bg-gray-600/70"
                          }`}
                        >
                          <div className="text-sm max-w-full overflow-x-hidden">
                            {message.role === "assistant" ? (
                              <>
                                {/* 🔍 TEMPORARY DEBUG: Check message object */}
                                {console.log("🔍 Message object:", message)}
                                {/* Check if this is the welcome message with Finley */}
                                {index === 0 && message.content.includes("Finley") && message.content.includes("AI-powered CFO assistant") ? (
                                  <div>
                                    {/* Finley name with sparkles icon */}
                                    <div className="flex items-center gap-2 mb-3">
                                      {/* <Sparkles className="h-4 w-4 text-[#464fa6] fill-[#180fb8]" /> */}
                                      {/* <span className="font-semibold text-foreground">Finley</span> */}
                                    </div>
                                    {/* Message content */}
                                    <div className="text-foreground">
                                      {message.content}
                                    </div>
                                  </div>
                                ) : (
                                  <FormattedMessage
                                    content={message.content}
                                    messageId={message.id}
                                    // functionCalls={message.functionCalls} // DISABLED - Chart rendering
                                    isDemoMode={isDemoMode}
                                    onRecommendationClick={handleRecommendationClick}
                                    // userQuery={userQuery} // DISABLED - Chart rendering
                                    // availableMonths={
                                    //   financialContext?.financialData
                                    //     ? Object.keys(
                                    //         financialContext.financialData
                                    //       )
                                    //     : []
                                    // } // DISABLED - Chart rendering
                                    // financialData={financialContext?.financialData} // DISABLED - Chart rendering
                                  />
                                )}
                              </>
                            ) : editingMessageId === message.id ? (
                              <div className="bg-white border border-border rounded-lg p-3 shadow-sm">
                                <textarea
                                  value={editingContent}
                                  onChange={(e) =>
                                    setEditingContent(e.target.value)
                                  }
                                  className="w-full p-3 border border-border rounded-lg resize-none focus:ring-2 focus:ring-[#0074C7] focus:border-transparent text-foreground bg-white text-sm"
                                  rows={4}
                                  autoFocus
                                  placeholder="Edit your message..."
                                  onKeyDown={(e) => {
                                    if (
                                      e.key === "Enter" &&
                                      (e.ctrlKey || e.metaKey)
                                    ) {
                                      e.preventDefault();
                                      saveEditedMessage();
                                    }
                                    if (e.key === "Escape") {
                                      cancelEdit();
                                    }
                                  }}
                                />
                                <div className="flex justify-end gap-2 mt-3 pt-2 border-t border-gray-100">
                                  <Button
                                    onClick={cancelEdit}
                                    variant="outline"
                                    size="sm"
                                    className="h-8 px-3 text-xs text-muted-foreground hover:text-foreground"
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    onClick={saveEditedMessage}
                                    disabled={
                                      !editingContent.trim() || isLoading
                                    }
                                    size="sm"
                                    className="h-8 px-3 bg-[#0074C7] hover:bg-[#081D40] text-white text-xs"
                                  >
                                    Save & Send
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <div className="whitespace-pre-wrap">
                                {message.content}
                              </div>
                            )}
                          </div>
                          {/* Hide timestamp for welcome message */}
                          {!(index === 0 && message.role === "assistant" && message.content.includes("Finley") && message.content.includes("AI-powered CFO assistant")) && (
                            <div
                              className={`text-xs mt-2 ${
                                message.role === "user"
                                  ? "text-white/70"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {message.timestamp instanceof Date
                                ? message.timestamp.toLocaleTimeString()
                                : new Date(
                                    message.timestamp
                                  ).toLocaleTimeString()}
                            </div>
                          )}
                        </div>

                        {/* Action buttons - Hide for welcome message */}
                        {editingMessageId !== message.id && !(index === 0 && message.role === "assistant" && message.content.includes("Finley") && message.content.includes("AI-powered CFO assistant")) && (
                          <div className="flex items-center gap-1 ml-2">
                            {message.role === "assistant" ? (
                              <>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() =>
                                    handleCopyToClipboard(
                                      message.content,
                                      message.id
                                    )
                                  }
                                  className="h-7 px-2 text-muted-foreground hover:text-foreground hover:bg-secondary transition-all duration-200"
                                >
                                  {copiedMessageId === message.id ? (
                                    <>
                                      <Check className="h-3 w-3 mr-1" />
                                      <span className="text-xs">Copied!</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="h-3 w-3 mr-1" />
                                      <span className="text-xs">Copy</span>
                                    </>
                                  )}
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    console.log(
                                      "🔍 RETRY BUTTON CLICKED!",
                                      message.id
                                    );
                                    retryMessage(message.id);
                                  }}
                                  disabled={isLoading || isStreaming}
                                  className="h-7 px-2 text-muted-foreground hover:text-foreground hover:bg-secondary transition-all duration-200 disabled:opacity-50"
                                >
                                  <RotateCcw className="h-3 w-3 mr-1" />
                                  <span className="text-xs">Retry</span>
                                </Button>
                              </>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  editUserMessage(message.id, message.content)
                                }
                                disabled={
                                  isLoading ||
                                  isStreaming ||
                                  editingMessageId !== null
                                }
                                className="h-7 px-2 text-muted-foreground hover:text-foreground hover:bg-secondary transition-all duration-200 disabled:opacity-50"
                              >
                                <Edit2 className="h-3 w-3 mr-1" />
                                <span className="text-xs">Edit</span>
                              </Button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* Try asking suggestions - Show right after Finley welcome message ONLY in new sessions */}
                  {isWelcomeMessage && isNewSession && (
                    <div className="w-full px-4 sm:px-6 mt-6 mb-2">
                      <div className="mx-auto max-w-2xl">
                        <div className="text-xs sm:text-sm text-muted-foreground mb-3 font-medium">
                          Try asking:
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {[
                            "Show me our Q3 profit margin by region",
                            "Compare YoY revenue growth for each product line",
                            "What are our top 5 expenses this quarter?",
                            "Forecast cash runway for next 12 months",
                          ].map((suggestion, idx) => (
                            <button
                              key={idx}
                              onClick={() => handleRecommendationClick(suggestion)}
                              className="px-3 sm:px-4 py-2 bg-muted hover:bg-secondary text-foreground text-xs sm:text-sm rounded-lg border border-border hover:border-[#0074C7] transition-all duration-200 break-words sm:whitespace-nowrap max-w-full sm:max-w-none"
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                  </>
                );
              })}

              {/* Typing indicator */}
              {isLoading && !isStreaming && (
                <div className="flex justify-start">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-secondary text-muted-foreground flex items-center justify-center">
                      <Bot className="h-6 w-6" />
                    </div>
                    <div className="bg-muted border border-border rounded-lg px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex space-x-1">
                          <div
                            className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                            style={{ animationDelay: "0ms" }}
                          ></div>
                          <div
                            className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                            style={{ animationDelay: "150ms" }}
                          ></div>
                          <div
                            className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                            style={{ animationDelay: "300ms" }}
                          ></div>
                        </div>
                        <span className="text-sm text-muted-foreground ml-2">
                          CFO is thinking...
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Streaming message */}
              {isStreaming && streamingMessage && (
                <div className="group flex justify-start">
                  <div className="flex items-start gap-3 max-w-[85%]">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-secondary text-muted-foreground flex items-center justify-center">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div className="flex flex-col gap-2 flex-1 min-w-0">
                      <div className="bg-muted border border-border text-foreground rounded-2xl px-4 py-3 relative transition-all duration-200 hover:border-border hover:bg-secondary/50">
                        <div className="text-sm whitespace-pre-wrap">
                          {/* 🔑 show only text during streaming */}
                          <FormattedMessage
                            content={streamingMessage}
                            isDemoMode={isDemoMode}
                            onRecommendationClick={handleRecommendationClick}
                            // renderCharts={false} // DISABLED - Chart rendering
                            // financialData={financialContext?.financialData} // DISABLED - Chart rendering
                          />
                          <div className="inline-block w-2 h-4 bg-gray-600 animate-pulse ml-1"></div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div
              className="chat-input-area p-4 safe-area-inset-bottom bg-transparent flex-shrink-0"
              style={{
                paddingBottom: isMobile
                  ? `${16 + safeAreaInsets.bottom}px`
                  : "16px",
              }}
            >
              <div className="mx-auto max-w-2xl">
                <div className="bg-white dark:bg-white border border-gray-100 dark:border-gray-300 rounded-2xl shadow-sm p-1 flex items-end gap-2 w-full max-w-2xl mx-auto">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Ask Finley anything about your finances..."
                    className="flex-1 px-3 sm:px-4 py-2 sm:py-3 border-0 rounded-xl resize-none focus:ring-0 focus:outline-none text-sm placeholder-gray-400 bg-transparent max-h-32 min-h-[40px] sm:min-h-[44px] dark:bg-white mobile-chat-input"
                    rows={1}
                    disabled={isLoading || isStreaming}
                    style={{
                      resize: "none",
                      height: "auto",
                      minHeight: isMobile ? "40px" : "44px",
                    }}
                    onInput={(e) => {
                      const target = e.target as HTMLTextAreaElement;
                      target.style.height = "auto";
                      target.style.height =
                        Math.min(target.scrollHeight, 128) + "px";
                    }}
                  />
                  {/* TEST BUTTON - Remove after testing */}
                  {/* <Button
                    onClick={testBlocks}
                    className="w-8 h-8 sm:w-10 sm:h-10 p-0 mr-2 bg-green-600 text-white rounded-xl hover:bg-green-700 flex items-center justify-center transition-all duration-200 mb-1"
                    title="Test Blocks"
                  >
                    🧪
                  </Button> */}
                  {(isLoading || isStreaming) ? (
                    <Button
                      onClick={stopGeneration}
                      className="w-8 h-8 sm:w-10 sm:h-10 p-0 bg-red-600 text-white rounded-xl hover:bg-red-700 flex items-center justify-center transition-all duration-200 mb-1 mobile-touch-target"
                    >
                      <Square className="h-4 w-4" />
                    </Button>
                  ) : (
                    <Button
                      onClick={sendMessage}
                      disabled={!input.trim()}
                      className="w-8 h-8 sm:w-10 sm:h-10 p-0 bg-[#0074C7] text-white rounded-xl hover:bg-[#081D40] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-200 mb-1 mobile-touch-target"
                    >
                      <Send className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Feature Cards - Show only in new sessions */}
            {isNewSession && (
              <div className="px-4 pb-4 safe-area-inset-bottom flex-shrink-0">
                <div className="mx-auto max-w-2xl">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Card 1: Natural Language Queries - Dark Blue */}
                    <div className="bg-[#081D40] rounded-lg p-4">
                      <h3 className="font-bold text-white mb-2 text-sm">
                        Natural Language Queries
                      </h3>
                      <p className="text-white text-xs">
                        Ask questions in plain English and get instant insights
                      </p>
                    </div>

                    {/* Card 2: Real-time Analysis - Yellow */}
                    <div className="bg-[#FFC615] rounded-lg p-4">
                      <h3 className="font-bold text-gray-900 mb-2 text-sm">
                        Real-time Analysis
                      </h3>
                      <p className="text-gray-900 text-xs">
                        Connected to your NetSuite data for up-to-date answers
                      </p>
                    </div>

                    {/* Card 3: Smart Forecasting - White/Light Gray */}
                    <div className="bg-gray-100 rounded-lg p-4 border border-gray-200">
                      <h3 className="font-bold text-gray-900 mb-2 text-sm">
                        Smart Forecasting
                      </h3>
                      <p className="text-gray-900 text-xs">
                        AI-powered predictions based on historical trends
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Custom Confirmation Dialog */}
          {showConfirmDialog && confirmDialog && (
            <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
              <div className="bg-card rounded-lg shadow-xl max-w-md w-full mx-4">
                <div className="p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-2">
                    {confirmDialog.title}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-6">
                    {confirmDialog.message}
                  </p>
                  <div className="flex justify-end gap-3">
                    <Button
                      onClick={handleCancel}
                      variant="outline"
                      size="sm"
                      className="px-4 py-2"
                    >
                      Cancel
                    </Button>
                    <Button
                      onClick={handleConfirm}
                      size="sm"
                      className="px-4 py-2 bg-red-50 dark:bg-red-900/200 hover:bg-red-600 text-white"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Chat Sidebar - Right Side */}
          <ChatSidebar
            currentSessionId={currentSessionId}
            onSelectSession={handleSelectSession}
            onNewSession={handleNewSession}
            isCollapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
            onConfirm={showConfirmation}
            isMobile={isMobile}
            isOpen={isMobileSidebarOpen}
            onClose={() => setIsMobileSidebarOpen(false)}
            refreshTrigger={refreshTrigger}
            instanceId={(() => {
              console.log(
                "🎯 [CFO Chatbot] Passing instanceId to ChatSidebar:",
                selectedInstance?.id
              );
              return selectedInstance?.id;
            })()}
          />
        </div>
      </BlurryFeature>
    </div>
  );
}
