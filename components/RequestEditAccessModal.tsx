"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { X, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useNotification } from "@/app/context/NotificationContext";

interface RequestEditAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  boardId: string;
  boardTitle: string;
  userEmail?: string;
  userName?: string;
}

interface RequestStatus {
  status: "idle" | "loading" | "success" | "error";
  message?: string;
  requestId?: string;
}

export default function RequestEditAccessModal({
  isOpen,
  onClose,
  boardId,
  boardTitle,
  userEmail,
  userName,
}: RequestEditAccessModalProps) {
  const [formData, setFormData] = useState({
    email: userEmail || "",
    name: userName || "",
    message: "",
  });
  const [requestStatus, setRequestStatus] = useState<RequestStatus>({
    status: "idle",
  });
  const { addNotification } = useNotification();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.email.trim()) {
      setRequestStatus({ status: "error", message: "Email is required" });
      return;
    }

    setRequestStatus({ status: "loading" });

    try {
      const response = await fetch("/api/board-edit-requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          board_id: boardId,
          requester_email: formData.email.trim(),
          requester_name: formData.name.trim() || undefined,
          request_message: formData.message.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setRequestStatus({
          status: "success",
          message:
            "Your request has been submitted successfully! The board owner will be notified.",
          requestId: data.request?.id,
        });

        // Add success notification
        addNotification(
          "success",
          "Edit Access Request Submitted",
          "Your edit access request has been submitted successfully. The board owner will be notified.",
          undefined,
          "general",
          "board-edit-requests"
        );

        // Reset form after successful submission
        setTimeout(() => {
          setFormData({
            email: userEmail || "",
            name: userName || "",
            message: "",
          });
          setRequestStatus({ status: "idle" });
          onClose();
        }, 3000);
      } else {
        setRequestStatus({
          status: "error",
          message: data.error || "Failed to submit request. Please try again.",
        });

        // Add error notification
        addNotification(
          "error",
          "Request Submission Failed",
          data.error ||
            "Failed to submit your edit access request. Please try again.",
          undefined,
          "general",
          "board-edit-requests"
        );
      }
    } catch (error) {
      console.error("Error submitting edit request:", error);
      setRequestStatus({
        status: "error",
        message: "Network error. Please check your connection and try again.",
      });

      // Add network error notification
      addNotification(
        "error",
        "Network Error",
        "Failed to submit your edit access request due to a network error. Please check your connection and try again.",
        undefined,
        "network",
        "board-edit-requests"
      );
    }
  };

  const handleClose = () => {
    if (requestStatus.status !== "loading") {
      setFormData({
        email: userEmail || "",
        name: userName || "",
        message: "",
      });
      setRequestStatus({ status: "idle" });
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="w-[500px] max-w-[90vw] mx-4 bg-card shadow-2xl border-2 border-blue-200 dark:border-blue-800 rounded-lg">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-foreground">
              Request Edit Access
            </h3>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClose}
              disabled={requestStatus.status === "loading"}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="mb-4">
            <p className="text-sm text-muted-foreground">
              Request edit access to <strong>{boardTitle}</strong>
            </p>
          </div>

          {requestStatus.status === "success" && (
            <Alert className="mb-4 border-green-200 bg-green-50 dark:bg-green-900/20">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800 dark:text-green-200">
                {requestStatus.message}
              </AlertDescription>
            </Alert>
          )}

          {requestStatus.status === "error" && (
            <Alert className="mb-4 border-red-200 bg-red-50 dark:bg-red-900/20">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <AlertDescription className="text-red-800 dark:text-red-200">
                {requestStatus.message}
              </AlertDescription>
            </Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="email" className="text-sm font-medium">
                Email Address *
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="your.email@example.com"
                required
                disabled={requestStatus.status === "loading"}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="name" className="text-sm font-medium">
                Full Name
              </Label>
              <Input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="Your full name"
                disabled={requestStatus.status === "loading"}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="message" className="text-sm font-medium">
                Message (Optional)
              </Label>
              <Textarea
                id="message"
                value={formData.message}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, message: e.target.value }))
                }
                placeholder="Tell the board owner why you need edit access..."
                rows={3}
                maxLength={500}
                disabled={requestStatus.status === "loading"}
                className="mt-1"
              />
              <p className="text-xs text-muted-foreground mt-1">
                {formData.message.length}/500 characters
              </p>
            </div>

            <div className="flex gap-2 justify-end pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={requestStatus.status === "loading"}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  requestStatus.status === "loading" || !formData.email.trim()
                }
              >
                {requestStatus.status === "loading" ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit Request"
                )}
              </Button>
            </div>
          </form>

          <div className="mt-4 pt-4 border-t text-xs text-muted-foreground">
            <p>
              The board owner will be notified of your request and can approve
              or reject it. You'll receive an email notification when they
              respond.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
