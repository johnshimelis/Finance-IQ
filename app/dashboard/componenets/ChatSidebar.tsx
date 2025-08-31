"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  MessageCircle,
  Plus,
  Edit2,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date | string;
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

interface ChatSidebarProps {
  currentSessionId: string | null;
  onSelectSession: (session: ChatSession) => void;
  onNewSession: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onConfirm?: (title: string, message: string, onConfirm: () => void) => void;
}

export default function ChatSidebar({
  currentSessionId,
  onSelectSession,
  onNewSession,
  isCollapsed,
  onToggleCollapse,
  onConfirm,
}: ChatSidebarProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  // Load sessions on component mount
  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      setIsLoadingSessions(true);
      const response = await fetch("/api/chat-sessions");
      const data = await response.json();

      if (data.sessions) {
        setSessions(data.sessions);
      }
    } catch (error) {
      console.error("Error loading sessions:", error);
    } finally {
      setIsLoadingSessions(false);
    }
  };

  const deleteSession = async (sessionId: string) => {
    try {
      const response = await fetch(
        `/api/chat-sessions?session_id=${sessionId}`,
        {
          method: "DELETE",
        }
      );

      if (response.ok) {
        setSessions(sessions.filter((s) => s.id !== sessionId));
      }
    } catch (error) {
      console.error("Error deleting session:", error);
    }
  };

  const saveSessionName = async (sessionId: string, newName: string) => {
    try {
      const response = await fetch("/api/chat-sessions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          session_name: newName,
        }),
      });

      if (response.ok) {
        setSessions(
          sessions.map((s) =>
            s.id === sessionId ? { ...s, session_name: newName } : s
          )
        );
      }
    } catch (error) {
      console.error("Error updating session name:", error);
    }
  };

  const generateSessionName = (firstMessage: string): string => {
    // Get first 3-4 words from the first user message
    const words = firstMessage.trim().split(" ").slice(0, 4);
    let name = words.join(" ");

    // Capitalize first letter and limit length
    if (name.length > 30) {
      name = name.substring(0, 27) + "...";
    }

    return name.charAt(0).toUpperCase() + name.slice(1);
  };

  // Expose functions to parent component
  const createNewSession = async (
    messages: Message[]
  ): Promise<string | null> => {
    try {
      if (messages.length === 0) return null;

      const firstUserMessage =
        messages.find((m) => m.role === "user")?.content || "New Chat";
      const sessionName = generateSessionName(firstUserMessage);

      const response = await fetch("/api/chat-sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_name: sessionName,
          messages: messages,
        }),
      });

      const data = await response.json();
      if (response.ok && data.session) {
        setSessions((prev) => [data.session, ...prev]);
        return data.session.id;
      }
    } catch (error) {
      console.error("Error creating session:", error);
    }
    return null;
  };

  const updateSession = async (sessionId: string, messages: Message[]) => {
    try {
      const response = await fetch("/api/chat-sessions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_id: sessionId,
          messages: messages,
        }),
      });

      if (response.ok) {
        // Update local state
        setSessions((prev) =>
          prev.map((s) =>
            s.id === sessionId
              ? { ...s, messages, last_message_at: new Date().toISOString() }
              : s
          )
        );
      }
    } catch (error) {
      console.error("Error updating session:", error);
    }
  };

  // Expose these functions to parent via ref or callback
  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as any).chatSidebarMethods = {
        createNewSession,
        updateSession,
        loadSessions,
      };
    }
  }, []); // Only set on mount

  return (
    <div
      className={`bg-white border-r border-gray-100 transition-all duration-300 ease-in-out ${
        isCollapsed ? "w-12" : "w-72"
      }`}
    >
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-50">
          {!isCollapsed && (
            <h2 className="text-sm font-medium text-foreground flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-muted-foreground" />
              Chat History
            </h2>
          )}
          <Button
            onClick={onToggleCollapse}
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 text-muted-foreground hover:text-muted-foreground hover:bg-muted"
          >
            {isCollapsed ? (
              <ChevronRight className="h-3 w-3" />
            ) : (
              <ChevronLeft className="h-3 w-3" />
            )}
          </Button>
        </div>

        {/* New Chat Button */}
        {!isCollapsed && (
          <div className="p-3 border-b border-gray-50">
            <Button
              onClick={onNewSession}
              className="w-full bg-muted hover:bg-secondary text-foreground border border-border rounded-lg py-2.5 px-3 text-left flex items-center gap-2 transition-colors text-sm font-medium"
            >
              <Plus className="h-4 w-4" />
              <span>New Chat</span>
            </Button>
          </div>
        )}

        {/* Collapsed New Chat Button */}
        {isCollapsed && (
          <div className="p-2">
            <Button
              onClick={onNewSession}
              variant="ghost"
              size="sm"
              className="w-full h-7 p-0 text-muted-foreground hover:text-muted-foreground hover:bg-muted"
              title="New Chat"
            >
              <Plus className="h-3 w-3" />
            </Button>
          </div>
        )}

        {/* Sessions List */}
        {!isCollapsed && (
          <div className="flex-1 overflow-y-auto p-3">
            {isLoadingSessions ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                <span className="ml-2 text-xs text-muted-foreground">
                  Loading...
                </span>
              </div>
            ) : sessions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-xs">
                No saved chats yet.
                <br />
                Start a conversation to create your first chat!
              </div>
            ) : (
              <div className="space-y-1">
                {sessions.map((session) => (
                  <div
                    key={session.id}
                    className={`group relative rounded-lg p-2.5 cursor-pointer transition-all duration-200 ${
                      currentSessionId === session.id
                        ? "bg-blue-50 dark:bg-blue-900/20 border border-blue-100"
                        : "hover:bg-muted border border-transparent"
                    }`}
                    onClick={() => onSelectSession(session)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        {editingSessionId === session.id ? (
                          <input
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onBlur={() => {
                              if (editingName.trim()) {
                                saveSessionName(session.id, editingName.trim());
                              }
                              setEditingSessionId(null);
                            }}
                            onKeyPress={(e) => {
                              if (e.key === "Enter") {
                                if (editingName.trim()) {
                                  saveSessionName(
                                    session.id,
                                    editingName.trim()
                                  );
                                }
                                setEditingSessionId(null);
                              }
                              if (e.key === "Escape") {
                                setEditingSessionId(null);
                              }
                            }}
                            className="w-full bg-white text-foreground text-xs border border-border rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-blue-400"
                            autoFocus
                          />
                        ) : (
                          <>
                            <h4 className="text-xs font-medium text-foreground truncate">
                              {session.session_name}
                            </h4>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {session.messages.length} messages •{" "}
                              {new Date(
                                session.last_message_at
                              ).toLocaleDateString()}
                            </p>
                          </>
                        )}
                      </div>

                      {/* Action buttons */}
                      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingSessionId(session.id);
                            setEditingName(session.session_name);
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-5 w-5 p-0 text-muted-foreground hover:text-muted-foreground hover:bg-secondary"
                        >
                          <Edit2 className="h-3 w-3" />
                        </Button>
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onConfirm) {
                              onConfirm(
                                "Delete Chat",
                                "Are you sure you want to delete this chat? This action cannot be undone.",
                                () => deleteSession(session.id)
                              );
                            } else {
                              if (confirm("Delete this chat?")) {
                                deleteSession(session.id);
                              }
                            }
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-5 w-5 p-0 text-muted-foreground hover:text-red-500 hover:bg-secondary"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Collapsed Session Indicators */}
        {isCollapsed && sessions.length > 0 && (
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {sessions.slice(0, 10).map((session) => (
              <div
                key={session.id}
                className={`w-7 h-7 rounded cursor-pointer transition-all duration-200 flex items-center justify-center ${
                  currentSessionId === session.id
                    ? "bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 dark:text-blue-300"
                    : "bg-secondary dark:bg-gray-600 hover:bg-secondary dark:hover:bg-muted0 text-muted-foreground"
                }`}
                onClick={() => onSelectSession(session)}
                title={session.session_name}
              >
                <MessageCircle className="h-3 w-3" />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
