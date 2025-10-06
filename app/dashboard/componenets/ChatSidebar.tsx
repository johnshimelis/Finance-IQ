"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/utils/supabase/client";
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
  isMobile?: boolean;
  isOpen?: boolean;
  onClose?: () => void;
  refreshTrigger?: number;
}

export default function ChatSidebar({
  currentSessionId,
  onSelectSession,
  onNewSession,
  isCollapsed,
  onToggleCollapse,
  onConfirm,
  isMobile = false,
  isOpen = true,
  onClose,
  refreshTrigger,
}: ChatSidebarProps) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const loadSessions = async (silent: boolean = false) => {
    if (!silent) {
      setIsLoadingSessions(true);
    }
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data, error } = await supabase
        .from("chat_sessions")
        .select("*")
        .eq("user_id", user.id)
        .order("last_message_at", { ascending: false });

      if (error) {
        console.error("Error loading sessions:", error);
        return;
      }

      if (data) {
        // If we're doing a background refresh, merge without changing order
        if (silent) {
          setSessions((prev) => {
            if (!prev || prev.length === 0) return data;
            const byId = new Map<string, ChatSession>(data.map((s) => [s.id, s]));
            const mergedInOrder = prev.map((s) => byId.get(s.id) || s);
            const extras = data.filter((s) => !prev.some((p) => p.id === s.id));
            return [...mergedInOrder, ...extras];
          });
        } else {
          setSessions(data);
        }
      }
    } catch (error) {
      console.error("Error loading sessions:", error);
    } finally {
      if (!silent) {
        setIsLoadingSessions(false);
      }
    }
  };

  const deleteSession = async (sessionId: string) => {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("chat_sessions")
        .delete()
        .eq("id", sessionId);

      if (error) {
        console.error("Error deleting session:", error);
        return;
      }

      setSessions((prev) => prev.filter((session) => session.id !== sessionId));
    } catch (error) {
      console.error("Error deleting session:", error);
    }
  };

  const updateSessionName = async (sessionId: string, newName: string) => {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("chat_sessions")
        .update({ session_name: newName })
        .eq("id", sessionId);

      if (error) {
        console.error("Error updating session:", error);
        return;
      }

      setSessions((prev) =>
        prev.map((session) =>
          session.id === sessionId
            ? { ...session, session_name: newName }
            : session
        )
      );
    } catch (error) {
      console.error("Error updating session:", error);
    }
  };

  const handleEdit = (session: ChatSession) => {
    setEditingSessionId(session.id);
    setEditingName(session.session_name);
  };

  const handleSave = () => {
    if (editingSessionId && editingName.trim()) {
      updateSessionName(editingSessionId, editingName.trim());
      setEditingSessionId(null);
      setEditingName("");
    }
  };

  const handleCancel = () => {
    setEditingSessionId(null);
    setEditingName("");
  };

  const handleDelete = (session: ChatSession) => {
    if (onConfirm) {
      onConfirm(
        "Delete Chat Session",
        `Are you sure you want to delete "${session.session_name}"? This action cannot be undone.`,
        () => deleteSession(session.id)
      );
    } else {
      deleteSession(session.id);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

    if (diffInHours < 24) {
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffInHours < 168) {
      // 7 days
      return date.toLocaleDateString([], { weekday: "short" });
    } else {
      return date.toLocaleDateString([], { month: "short", day: "numeric" });
    }
  };

  // Create new session method
  const createNewSession = async (messages: Message[]): Promise<string | null> => {
    try {
      const supabase = createClient();
      const { data: { user }, } = await supabase.auth.getUser();
      if (!user) { console.error("No authenticated user"); return null; }

      const firstUserMessage = messages.find(m => m.role === "user");
      const sessionName = firstUserMessage ? 
        firstUserMessage.content.slice(0, 50) + (firstUserMessage.content.length > 50 ? "..." : "") : 
        "New Chat";

      const { data, error } = await supabase
        .from("chat_sessions")
        .insert({
          user_id: user.id,
          session_name: sessionName,
          messages: messages,
          last_message_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) {
        console.error("Error creating new session:", error);
        return null;
      }

      const newSession: ChatSession = {
        id: data.id,
        user_id: data.user_id,
        session_name: data.session_name,
        messages: data.messages,
        created_at: data.created_at,
        updated_at: data.updated_at,
        last_message_at: data.last_message_at
      };

      setSessions(prev => [newSession, ...prev]);
      return data.id;
    } catch (error) {
      console.error("Error creating new session:", error);
      return null;
    }
  };

  // Update existing session method
  const updateSession = async (sessionId: string, messages: Message[]): Promise<boolean> => {
    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("chat_sessions")
        .update({
          messages: messages,
          last_message_at: new Date().toISOString()
        })
        .eq("id", sessionId);

      if (error) {
        console.error("Error updating session:", error);
        return false;
      }

      setSessions(prev => prev.map(session => 
        session.id === sessionId 
          ? { ...session, messages, last_message_at: new Date().toISOString() }
          : session
      ));
      return true;
    } catch (error) {
      console.error("Error updating session:", error);
      return false;
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  // Reload sessions when refreshTrigger changes (silent merge, no reorder)
  useEffect(() => {
    if (refreshTrigger) {
      loadSessions(true);
    }
  }, [refreshTrigger]);

  // Expose methods to window object for access by CFO chatbot
  useEffect(() => {
    (window as any).chatSidebarMethods = {
      createNewSession,
      updateSession,
      loadSessions
    };

    return () => {
      delete (window as any).chatSidebarMethods;
    };
  }, []);

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-4 ">
        {!isCollapsed && (
          <h2 className="text-sm font-medium text-foreground flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-muted-foreground" />
            Chat History
          </h2>
        )}
        <div className="flex items-center gap-2">
          {isMobile && onClose && (
            <Button
              onClick={onClose}
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0 text-muted-foreground hover:text-muted-foreground hover:bg-muted md:hidden"
            >
              <ChevronLeft className="h-3 w-3" />
            </Button>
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
      </div>

      {/* New Chat Button */}
      {!isCollapsed && (
        <div className="p-3 border-gray-50">
          <Button
            onClick={onNewSession}
            className="w-full bg-muted hover:bg-secondary text-foreground  rounded-lg py-2.5 px-3 text-left flex items-center gap-2 transition-colors text-sm font-medium"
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
        <div className="flex-1 overflow-y-auto p-3 mobile-sidebar-content">
          {isLoadingSessions ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              <span className="ml-2 text-xs text-muted-foreground">
                Loading...
              </span>
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-8">
              <MessageCircle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">
                No chat history yet
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {sessions.map((session) => (
                <div
                  key={session.id}
                  className={`group relative rounded-lg p-2 cursor-pointer transition-all duration-200 mobile-sidebar-session-item ${
                    currentSessionId === session.id
                      ? "bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                      : "hover:bg-secondary dark:hover:bg-muted text-foreground"
                  }`}
                  onClick={() => onSelectSession(session)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1 min-w-0">
                      {editingSessionId === session.id ? (
                        <input
                          type="text"
                          value={editingName}
                          onChange={(e) => setEditingName(e.target.value)}
                          onBlur={handleSave}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              handleSave();
                            } else if (e.key === "Escape") {
                              handleCancel();
                            }
                          }}
                          className="w-full text-xs bg-transparent border-none outline-none"
                          autoFocus
                        />
                      ) : (
                        <div className="text-xs font-medium truncate mobile-sidebar-session-name">
                          {session.session_name}
                        </div>
                      )}
                      <div className="text-xs text-muted-foreground mobile-sidebar-session-time">
                        {formatDate(session.last_message_at)}
                      </div>
                    </div>

                    {editingSessionId !== session.id && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEdit(session);
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                        >
                          <Edit2 className="h-3 w-3" />
                        </Button>
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(session);
                          }}
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    )}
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
                  ? "bg-blue-100 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                  : "bg-secondary dark:bg-gray-600 hover:bg-secondary dark:hover:bg-muted text-muted-foreground"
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
  );

  // Mobile version with overlay
  if (isMobile) {
    return (
      <>
        {/* Mobile Overlay */}
        {isOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
            onClick={onClose}
          />
        )}

        {/* Mobile Sidebar */}
        <div
          className={`fixed left-0 top-0 h-full bg-white  border-gray-100 z-50 transform transition-transform duration-300 ease-in-out md:hidden ${
            isOpen ? "translate-x-0" : "-translate-x-full"
          } ${isCollapsed ? "w-12" : "w-80 sm:w-96"}`}
        >
          <SidebarContent />
        </div>
      </>
    );
  }

  // Desktop version
  return (
    <div
      className={`bg-white  border-gray-100 transition-all duration-300 ease-in-out hidden md:block ${
        isCollapsed ? "w-12" : "w-80 lg:w-72"
      }`}
    >
      <SidebarContent />
    </div>
  );
}
