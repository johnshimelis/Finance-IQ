"use client";

import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ChevronDown,
  ChevronUp,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useNotification } from "@/app/context/NotificationContext";

interface EditRequest {
  id: string;
  requester_email: string;
  requester_name?: string;
  request_message?: string;
  status: "pending" | "approved" | "rejected" | "expired";
  requested_at: string;
  responded_at?: string;
  response_message?: string;
  expires_at: string;
}

interface OwnerNotificationPanelProps {
  boardId: string;
  isOwner: boolean;
}

interface RequestActionStatus {
  requestId: string;
  status: "idle" | "loading" | "success" | "error";
  message?: string;
}

export default function OwnerNotificationPanel({
  boardId,
  isOwner,
}: OwnerNotificationPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [requests, setRequests] = useState<EditRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<RequestActionStatus[]>([]);
  const { addNotification } = useNotification();

  // Don't render if user is not the owner
  if (!isOwner) return null;

  const fetchRequests = async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `/api/board-edit-requests?board_id=${boardId}`
      );
      const data = await response.json();

      if (response.ok) {
        setRequests(data.requests || []);
      } else {
        setError(data.error || "Failed to fetch requests");
      }
    } catch (err) {
      console.error("Error fetching requests:", err);
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAction = async (
    requestId: string,
    action: "approve" | "reject"
  ) => {
    // Update local state immediately for better UX
    setActionStatus((prev) => [
      ...prev.filter((s) => s.requestId !== requestId),
      {
        requestId,
        status: "loading",
      },
    ]);

    try {
      const response = await fetch("/api/board-edit-requests", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          request_id: requestId,
          action,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        // Update local state
        setRequests((prev) =>
          prev.map((req) =>
            req.id === requestId
              ? {
                  ...req,
                  status: action === "approve" ? "approved" : "rejected",
                  responded_at: new Date().toISOString(),
                }
              : req
          )
        );

        setActionStatus((prev) => [
          ...prev.filter((s) => s.requestId !== requestId),
          {
            requestId,
            status: "success",
            message: `Request ${
              action === "approve" ? "approved" : "rejected"
            } successfully`,
          },
        ]);

        // Add notification
        addNotification(
          "success",
          `Edit Request ${action === "approve" ? "Approved" : "Rejected"}`,
          `The edit access request has been ${
            action === "approve" ? "approved" : "rejected"
          } successfully.`,
          undefined,
          "general",
          "board-edit-requests"
        );

        // Clear success message after 3 seconds
        setTimeout(() => {
          setActionStatus((prev) =>
            prev.filter((s) => s.requestId !== requestId)
          );
        }, 3000);
      } else {
        setActionStatus((prev) => [
          ...prev.filter((s) => s.requestId !== requestId),
          {
            requestId,
            status: "error",
            message: data.error || `Failed to ${action} request`,
          },
        ]);

        // Add error notification
        addNotification(
          "error",
          "Edit Request Action Failed",
          data.error || `Failed to ${action} the edit access request.`,
          undefined,
          "general",
          "board-edit-requests"
        );
      }
    } catch (err) {
      console.error(`Error ${action}ing request:`, err);
      setActionStatus((prev) => [
        ...prev.filter((s) => s.requestId !== requestId),
        {
          requestId,
          status: "error",
          message: "Network error. Please try again.",
        },
      ]);

      // Add error notification
      addNotification(
        "error",
        "Network Error",
        "Failed to process the edit access request due to a network error. Please try again.",
        undefined,
        "network",
        "board-edit-requests"
      );
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return (
          <Badge variant="outline" className="text-amber-600 border-amber-300">
            Pending
          </Badge>
        );
      case "approved":
        return (
          <Badge variant="outline" className="text-green-600 border-green-300">
            Approved
          </Badge>
        );
      case "rejected":
        return (
          <Badge variant="outline" className="text-red-600 border-red-300">
            Rejected
          </Badge>
        );
      case "expired":
        return (
          <Badge variant="outline" className="text-gray-600 border-gray-300">
            Expired
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const pendingRequests = requests.filter((req) => req.status === "pending");
  const totalRequests = requests.length;

  useEffect(() => {
    if (isExpanded && requests.length === 0) {
      fetchRequests();
    }
  }, [isExpanded, boardId]);

  return (
    <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4 mb-4">
      <div
        className="flex items-center justify-between cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-amber-600" />
          <span className="font-medium text-amber-800 dark:text-amber-200">
            Edit Access Requests
          </span>
          {pendingRequests.length > 0 && (
            <Badge variant="destructive" className="ml-2">
              {pendingRequests.length}
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2">
          {totalRequests > 0 && (
            <span className="text-sm text-amber-600 dark:text-amber-400">
              {totalRequests} total
            </span>
          )}
          {isExpanded ? (
            <ChevronUp className="h-4 w-4 text-amber-600" />
          ) : (
            <ChevronDown className="h-4 w-4 text-amber-600" />
          )}
        </div>
      </div>

      {isExpanded && (
        <div className="mt-4 space-y-4">
          {loading && (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-5 w-5 animate-spin text-amber-600" />
              <span className="ml-2 text-sm text-amber-600">
                Loading requests...
              </span>
            </div>
          )}

          {error && (
            <Alert className="border-red-200 bg-red-50 dark:bg-red-900/20">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800 dark:text-red-200">
                {error}
              </AlertDescription>
            </Alert>
          )}

          {!loading && !error && requests.length === 0 && (
            <div className="text-center py-4 text-amber-600 dark:text-amber-400">
              <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No edit access requests yet</p>
            </div>
          )}

          {!loading && !error && requests.length > 0 && (
            <div className="space-y-3">
              {requests.map((request) => {
                const actionStatusForRequest = actionStatus.find(
                  (s) => s.requestId === request.id
                );
                const isExpired = new Date(request.expires_at) < new Date();

                return (
                  <div
                    key={request.id}
                    className="bg-white dark:bg-gray-800 border border-amber-200 dark:border-amber-700 rounded-lg p-4"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-gray-900 dark:text-gray-100">
                            {request.requester_name || "Unknown User"}
                          </span>
                          {getStatusBadge(request.status)}
                          {isExpired && request.status === "pending" && (
                            <Badge
                              variant="outline"
                              className="text-orange-600 border-orange-300"
                            >
                              Expired
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                          {request.requester_email}
                        </p>
                        <div className="flex items-center gap-1 mt-1 text-xs text-gray-500">
                          <Clock className="h-3 w-3" />
                          <span>
                            Requested {formatDate(request.requested_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {request.request_message && (
                      <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-700 rounded text-sm text-gray-700 dark:text-gray-300">
                        "{request.request_message}"
                      </div>
                    )}

                    {request.response_message && (
                      <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 rounded text-sm text-blue-700 dark:text-blue-300">
                        <strong>Your response:</strong> "
                        {request.response_message}"
                      </div>
                    )}

                    {actionStatusForRequest && (
                      <div className="mt-2">
                        {actionStatusForRequest.status === "loading" && (
                          <div className="flex items-center text-sm text-blue-600">
                            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                            Processing...
                          </div>
                        )}
                        {actionStatusForRequest.status === "success" && (
                          <div className="flex items-center text-sm text-green-600">
                            <CheckCircle className="h-4 w-4 mr-2" />
                            {actionStatusForRequest.message}
                          </div>
                        )}
                        {actionStatusForRequest.status === "error" && (
                          <div className="flex items-center text-sm text-red-600">
                            <XCircle className="h-4 w-4 mr-2" />
                            {actionStatusForRequest.message}
                          </div>
                        )}
                      </div>
                    )}

                    {request.status === "pending" && !isExpired && (
                      <div className="flex gap-2 mt-3">
                        <Button
                          size="sm"
                          onClick={() =>
                            handleRequestAction(request.id, "approve")
                          }
                          disabled={
                            actionStatusForRequest?.status === "loading"
                          }
                          className="bg-green-600 hover:bg-green-700 text-white"
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleRequestAction(request.id, "reject")
                          }
                          disabled={
                            actionStatusForRequest?.status === "loading"
                          }
                          className="border-red-300 text-red-600 hover:bg-red-50"
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {!loading && !error && (
            <div className="flex justify-between items-center pt-2 border-t border-amber-200 dark:border-amber-700">
              <Button
                variant="ghost"
                size="sm"
                onClick={fetchRequests}
                className="text-amber-600 hover:text-amber-700"
              >
                Refresh
              </Button>
              <span className="text-xs text-amber-600 dark:text-amber-400">
                Requests expire after 30 days
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
