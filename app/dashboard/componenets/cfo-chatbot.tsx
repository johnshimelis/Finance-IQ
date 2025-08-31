"use client";

import { useEffect, useState, useRef } from "react";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FeedbackButton } from "@/components/ui/feedback-button";
import jsPDF from "jspdf";
import ChatSidebar from "./ChatSidebar";
import { copyToClipboard, getClipboardErrorMessage } from "@/utils/clipboard";
import BlurryFeature from "@/app/components/blurryFeature";
import { useNetSuiteInstance } from "@/app/context/NetSuiteInstanceContext";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date | string;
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
}

// Advanced markdown formatter with table support for Gemini AI
function FormattedMessage({
  content,
  messageId,
}: {
  content: string;
  messageId?: string;
}) {
  const parseMarkdown = (text: string): string => {
    let html = text;

    // Convert markdown tables to HTML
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

        // Generate clean HTML table
        let tableHtml = `<div class="my-6 mb-8 relative group">
        <div class="overflow-x-auto rounded-lg shadow-md border border-border bg-white">
          <table class="min-w-full divide-y divide-gray-300">`;

        // Header
        tableHtml +=
          '<thead class="bg-gradient-to-r from-blue-50 via-indigo-50 to-blue-50"><tr>';
        headerCells.forEach((header) => {
          tableHtml += `<th class="px-6 py-4 text-left text-xs font-bold text-foreground uppercase tracking-wider border-b-2 border-blue-200 dark:border-blue-800">${header}</th>`;
        });
        tableHtml += "</tr></thead>";

        // Body
        tableHtml += '<tbody class="divide-y divide-gray-200">';
        dataRows.forEach((row, rowIndex) => {
          const bgClass =
            rowIndex % 2 === 0
              ? "bg-white hover:bg-blue-50 dark:bg-blue-900/20"
              : "bg-muted hover:bg-blue-50 dark:bg-blue-900/20";
          tableHtml += `<tr class="${bgClass} transition-colors duration-150">`;
          row.forEach((cell) => {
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
              formattedCell = `<span class="text-foreground font-medium">${cell}</span>`;
            }
            tableHtml += `<td class="px-6 py-4 text-sm whitespace-nowrap">${formattedCell}</td>`;
          });
          tableHtml += "</tr>";
        });
        tableHtml += "</tbody></table></div></div>";

        return tableHtml;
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

    // Convert bold text
    html = html.replace(
      /\*\*([^*]+)\*\*/g,
      '<strong class="font-semibold text-[#0074C7] bg-[#0074C7]/10 px-1 py-0.5 rounded">$1</strong>'
    );

    // Handle bullet points
    const lines = html.split("\n");
    let processedLines: string[] = [];
    let inList = false;

    lines.forEach((line, index) => {
      if (line.match(/^[\s]*[•\-\*] /)) {
        const leadingSpaces = line.match(/^(\s*)/)?.[1]?.length || 0;
        const content = line.replace(/^[\s]*[•\-\*] /, "");
        const indentLevel = Math.floor(leadingSpaces / 2);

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

    return html;
  };

  return (
    <div className="formatted-content">
      <div dangerouslySetInnerHTML={{ __html: parseMarkdown(content) }} />
    </div>
  );
}

export default function CFOChatbot() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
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

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Get NetSuite instance context
  const { selectedInstance } = useNetSuiteInstance();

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

  // Scroll to bottom when new messages are added or when streaming
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingMessage]);

  // Monitor selectedInstance changes to update demo mode
  useEffect(() => {
    if (selectedInstance) {
      console.log("Selected instance changed:", selectedInstance.id);
      // The isDemoMode will automatically update since it's derived from selectedInstance
      // You can add any additional logic here if needed when instance changes
    }
  }, [selectedInstance]);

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

      // Re-send the request with the conversation history up to the user message
      const conversationHistory = messagesUpToUser.slice(0, -1); // Exclude the user message we're retrying

      const response = await fetch("/api/cfo-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: userMessage.content,
          conversationHistory: conversationHistory,
        }),
      });

      const data = await response.json();

      if (data.success) {
        if (!data.response || data.response.trim().length < 50) {
          throw new Error(
            "Received incomplete response from CFO. Please try again."
          );
        }

        await simulateStreaming(data.response);
      } else {
        if (response.status === 429) {
          const retryAfter = data.retryAfter || 60;
          throw new Error(
            `Rate limit exceeded. Please wait ${retryAfter} seconds before trying again.`
          );
        }
        if (response.status === 401) {
          throw new Error(
            "Gemini API key is invalid or missing. Please check your configuration."
          );
        }
        throw new Error(data.error || "Failed to get response");
      }
    } catch (error) {
      console.error("Error retrying message:", error);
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
          }),
        });

        const data = await response.json();

        if (data.success) {
          if (!data.response || data.response.trim().length < 50) {
            throw new Error(
              "Received incomplete response from CFO. Please try again."
            );
          }

          await simulateStreaming(data.response);
        } else {
          if (response.status === 429) {
            const retryAfter = data.retryAfter || 60;
            throw new Error(
              `Rate limit exceeded. Please wait ${retryAfter} seconds before trying again.`
            );
          }
          if (response.status === 401) {
            throw new Error(
              "Gemini API key is invalid or missing. Please check your configuration."
            );
          }
          throw new Error(data.error || "Failed to get response");
        }
      }
    } catch (error) {
      console.error("Error editing message:", error);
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
      if (messages.length === 0) return;

      // Don't auto-save new sessions until user sends a message
      if (isNewSession && !messages.some((m) => m.role === "user")) {
        return;
      }

      if (currentSessionId) {
        // Update existing session
        if ((window as any).chatSidebarMethods) {
          await (window as any).chatSidebarMethods.updateSession(
            currentSessionId,
            messages
          );
        }
      } else {
        // Create new session only when user has sent a message
        if (
          messages.some((m) => m.role === "user") &&
          (window as any).chatSidebarMethods
        ) {
          const newSessionId = await (
            window as any
          ).chatSidebarMethods.createNewSession(messages);
          if (newSessionId) {
            setCurrentSessionId(newSessionId);
            setIsNewSession(false); // No longer a new unsaved session
          }
        }
      }
    } catch (error) {
      console.error("Error auto-saving session:", error);
    }
  };

  // Auto-save when messages change (with debounce)
  useEffect(() => {
    const timer = setTimeout(() => {
      autoSaveSession();
    }, 1000); // Save 1 second after last message

    return () => clearTimeout(timer);
  }, [messages, isNewSession]);

  const handleSelectSession = (session: ChatSession) => {
    // Convert timestamp strings back to Date objects
    const messagesWithDates = session.messages.map((message) => ({
      ...message,
      timestamp: new Date(message.timestamp),
    }));
    setMessages(messagesWithDates);
    setCurrentSessionId(session.id);
    setIsNewSession(false); // This is an existing session
  };

  const handleNewSession = () => {
    setMessages([]);
    setCurrentSessionId(null);
    setIsNewSession(true); // Mark as new unsaved session

    // Add welcome message for new session - but don't save yet
    if (financialContext) {
      const welcomeMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: `Hi! I'm your AI CFO advisor for ${financialContext.companyName}. 

I have access to your synced financial data. Ask me anything about your finances!`,
        timestamp: new Date(),
      };
      setMessages([welcomeMessage]);
    }
  };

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

  // Enhanced streaming effect function
  const simulateStreaming = async (text: string) => {
    setIsStreaming(true);
    setStreamingMessage("");

    const cleanedText = text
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

    for (let i = 0; i < words.length; i++) {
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
      setStreamingMessage((prev) => prev + (i === 0 ? "" : " ") + words[i]);

      if (i % 50 === 0 && i > 0) {
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 200));

    setIsStreaming(false);

    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: "assistant",
      content: cleanedText,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, assistantMessage]);
    setStreamingMessage("");
  };

  // Load financial context on component mount
  useEffect(() => {
    loadFinancialContext();
  }, []);

  const loadFinancialContext = async () => {
    try {
      setIsLoadingContext(true);
      setIsInitialLoading(true);

      const supabase = createClient();
      const { data: sessionData } = await supabase.auth.getSession();

      if (sessionData.session) {
        const currentUserId = sessionData.session.user.id;

        const response = await fetch(
          `/api/financial-data?userId=${currentUserId}`
        );
        const financeData = await response.json();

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
            content: `Hi! I'm your AI CFO advisor for ${context.companyName}. 

I have access to your synced financial data. Ask me anything about your finances!`,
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

    try {
      const response = await fetch("/api/cfo-chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: input,
          conversationHistory: messages,
        }),
      });

      const data = await response.json();

      if (data.success) {
        if (!data.response || data.response.trim().length < 50) {
          throw new Error(
            "Received incomplete response from CFO. Please try again."
          );
        }

        await simulateStreaming(data.response);
      } else {
        if (response.status === 429) {
          const retryAfter = data.retryAfter || 60;
          throw new Error(
            `Rate limit exceeded. Please wait ${retryAfter} seconds before trying again.`
          );
        }
        if (response.status === 401) {
          throw new Error(
            "Gemini API key is invalid or missing. Please check your configuration."
          );
        }
        throw new Error(data.error || "Failed to get response");
      }
    } catch (error) {
      console.error("Error sending message:", error);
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
          <div className="text-sm text-muted-foreground">
            Loading...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex">
      <BlurryFeature
        message="Add netsuite company to use AI CFO Advisor"
        subMessage="Connect your NetSuite account to access the full AI CFO Advisor functionality"
        className={isDemoMode ? "hidden" : ""}
      >
        <div className="h-full flex">
          {/* Chat Sidebar */}
          <ChatSidebar
            currentSessionId={currentSessionId}
            onSelectSession={handleSelectSession}
            onNewSession={handleNewSession}
            isCollapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
            onConfirm={showConfirmation}
          />

          {/* Main Chat Area */}
          <div className="flex-1 flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-6 pt-4 pb-4 border-b border-gray-50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-[#0074C7]/10 rounded-lg">
                  <Bot className="h-5 w-5 text-[#0074C7]" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-medium text-foreground">
                      AI CFO Advisor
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
                    <div className="w-1.5 h-1.5 bg-[#0074C7] rounded-full"></div>
                    <div className="text-xs text-muted-foreground">
                      Online • Financial analysis assistant
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-xs text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                  {messages.length} messages
                </div>
                {isNewSession && (
                  <div className="text-xs text-[#FFC615] bg-[#FFC615]/10 px-2.5 py-1 rounded-full border border-[#FFC615]/20">
                    Unsaved
                  </div>
                )}
                {messages.length > 0 && (
                  <Button
                    onClick={exportChatToPDF}
                    variant="outline"
                    size="sm"
                    className="h-7 px-2.5 text-muted-foreground hover:text-foreground hover:bg-muted border-gray-100 transition-all duration-200"
                  >
                    <FileText className="h-3 w-3 mr-1" />
                    <span className="text-xs">Export PDF</span>
                  </Button>
                )}
              </div>
            </div>

            {/* Messages */}
            <div
              className="flex-1 overflow-y-auto px-6 space-y-6 pb-32"
              style={{ maxHeight: "calc(100vh - 200px)" }}
            >
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`group flex ${
                    message.role === "user" ? "justify-end" : "justify-start"
                  }`}
                  onMouseEnter={() => setHoveredMessageId(message.id)}
                  onMouseLeave={() => setHoveredMessageId(null)}
                >
                  <div
                    className={`flex items-start gap-3 max-w-[85%] ${
                      message.role === "user" ? "flex-row-reverse" : "flex-row"
                    }`}
                  >
                    <div
                      className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                        message.role === "user"
                          ? "bg-[#0074C7] text-white"
                          : "bg-secondary dark:bg-gray-600 text-muted-foreground"
                      }`}
                    >
                      {message.role === "user" ? (
                        <User className="h-4 w-4" />
                      ) : (
                        <Bot className="h-4 w-4" />
                      )}
                    </div>

                    <div className="flex flex-col gap-2 flex-1">
                      <div
                        className={`rounded-2xl px-4 py-3 relative transition-all duration-200 ${
                          message.role === "user"
                            ? "bg-[#0074C7] text-white"
                            : "bg-muted text-foreground border border-gray-100 dark:border-gray-600 hover:border-border dark:hover:border-gray-500 hover:bg-secondary/70 dark:hover:bg-gray-600/70"
                        }`}
                      >
                        <div className="text-sm">
                          {message.role === "assistant" ? (
                            <FormattedMessage
                              content={message.content}
                              messageId={message.id}
                            />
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
                                  disabled={!editingContent.trim() || isLoading}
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
                        <div
                          className={`text-xs mt-2 ${
                            message.role === "user"
                              ? "text-white/70"
                              : "text-muted-foreground"
                          }`}
                        >
                          {message.timestamp instanceof Date
                            ? message.timestamp.toLocaleTimeString()
                            : new Date(message.timestamp).toLocaleTimeString()}
                        </div>
                      </div>

                      {/* Action buttons */}
                      {editingMessageId !== message.id && (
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
                                onClick={() => retryMessage(message.id)}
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
              ))}

              {/* Typing indicator */}
              {isLoading && !isStreaming && (
                <div className="flex justify-start">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 w-8 h-8 rounded-full bg-secondary text-muted-foreground flex items-center justify-center">
                      <Bot className="h-4 w-4" />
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
                    <div className="flex flex-col gap-2 flex-1">
                      <div className="bg-muted border border-border text-foreground rounded-2xl px-4 py-3 relative transition-all duration-200 hover:border-border hover:bg-secondary/50">
                        <div className="text-sm whitespace-pre-wrap">
                          <FormattedMessage content={streamingMessage} />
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
            <div className="p-4 border-t border-gray-100">
              <div className="max-w-4xl mx-auto">
                <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-1 flex items-end gap-2 relative">
                  <textarea
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Message AI CFO Advisor..."
                    className="flex-1 px-4 py-3 border-0 rounded-xl resize-none focus:ring-0 focus:outline-none text-sm placeholder-gray-400 bg-transparent max-h-32 min-h-[44px]"
                    rows={1}
                    disabled={isLoading || isStreaming}
                    style={{
                      resize: "none",
                      height: "auto",
                      minHeight: "44px",
                    }}
                    onInput={(e) => {
                      const target = e.target as HTMLTextAreaElement;
                      target.style.height = "auto";
                      target.style.height =
                        Math.min(target.scrollHeight, 128) + "px";
                    }}
                  />
                  <Button
                    onClick={sendMessage}
                    disabled={!input.trim() || isLoading || isStreaming}
                    className="w-10 h-10 p-0 bg-[#0074C7] text-white rounded-xl hover:bg-[#081D40] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center transition-all duration-200 mb-1"
                  >
                    {isLoading || isStreaming ? (
                      <div className="flex space-x-0.5">
                        <div
                          className="w-1 h-1 bg-white rounded-full animate-bounce"
                          style={{ animationDelay: "0ms" }}
                        ></div>
                        <div
                          className="w-1 h-1 bg-white rounded-full animate-bounce"
                          style={{ animationDelay: "150ms" }}
                        ></div>
                        <div
                          className="w-1 h-1 bg-white rounded-full animate-bounce"
                          style={{ animationDelay: "300ms" }}
                        ></div>
                      </div>
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            </div>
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
        </div>
      </BlurryFeature>
    </div>
  );
}
