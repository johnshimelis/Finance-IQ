"use client";

import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

interface ProfileLoadingScreenProps {
  className?: string;
}

export function ProfileLoadingScreen({ className }: ProfileLoadingScreenProps) {
  return (
    <div className={cn("min-h-screen bg-background", className)}>
      <div className="container mx-auto py-8 px-4">
        <div className="max-w-xl mx-auto">
          {/* Header Skeleton */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary/10 dark:bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
              <div className="w-8 h-8 bg-primary/20 rounded-full flex items-center justify-center">
                <div className="w-4 h-4 bg-primary/40 rounded-full"></div>
              </div>
            </div>
            <div className="h-8 bg-muted rounded-lg w-64 mx-auto mb-2 animate-pulse"></div>
            <div className="h-4 bg-muted rounded w-48 mx-auto animate-pulse"></div>
          </div>

          {/* Form Card Skeleton */}
          <Card className="border shadow-sm bg-card/80 backdrop-blur-sm">
            <CardContent className="p-6">
              <div className="space-y-5">
                {/* Name fields */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <div className="h-4 bg-muted rounded w-20 animate-pulse"></div>
                    <div className="h-10 bg-muted rounded animate-pulse"></div>
                  </div>
                  <div className="space-y-1">
                    <div className="h-4 bg-muted rounded w-20 animate-pulse"></div>
                    <div className="h-10 bg-muted rounded animate-pulse"></div>
                  </div>
                </div>

                {/* Email field */}
                <div className="space-y-1">
                  <div className="h-4 bg-muted rounded w-12 animate-pulse"></div>
                  <div className="h-10 bg-muted rounded animate-pulse"></div>
                  <div className="h-3 bg-muted rounded w-64 animate-pulse"></div>
                </div>

                {/* Company field */}
                <div className="space-y-1">
                  <div className="h-4 bg-muted rounded w-24 animate-pulse"></div>
                  <div className="h-10 bg-muted rounded animate-pulse"></div>
                </div>

                {/* Phone field */}
                <div className="space-y-1">
                  <div className="h-4 bg-muted rounded w-16 animate-pulse"></div>
                  <div className="h-10 bg-muted rounded animate-pulse"></div>
                </div>

                {/* Submit button */}
                <div className="h-11 bg-primary/20 rounded animate-pulse"></div>
              </div>
            </CardContent>
          </Card>

          {/* Security Card Skeleton */}
          <Card className="border shadow-sm bg-card/80 backdrop-blur-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-muted animate-pulse">
                  <div className="h-4 w-4 bg-muted-foreground/20 rounded"></div>
                </div>
                <div className="h-6 bg-muted rounded w-16 animate-pulse"></div>
              </div>
              <div className="h-4 bg-muted rounded w-64 animate-pulse"></div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-4 rounded-lg border bg-muted/30">
                <div className="space-y-1">
                  <div className="h-4 bg-muted rounded w-16 animate-pulse"></div>
                  <div className="h-3 bg-muted rounded w-24 animate-pulse"></div>
                </div>
                <div className="h-8 bg-muted rounded w-16 animate-pulse"></div>
              </div>
            </CardContent>
          </Card>

          {/* Loading indicator */}
          <div className="flex justify-center mt-8">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-primary rounded-full animate-bounce"></div>
              <div
                className="w-2 h-2 bg-primary/60 rounded-full animate-bounce"
                style={{ animationDelay: "0.1s" }}
              ></div>
              <div
                className="w-2 h-2 bg-primary/40 rounded-full animate-bounce"
                style={{ animationDelay: "0.2s" }}
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
