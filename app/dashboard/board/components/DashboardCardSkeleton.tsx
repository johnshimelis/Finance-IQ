import React from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface DashboardCardSkeletonProps {
  count?: number;
}

export default function DashboardCardSkeleton({ count = 6 }: DashboardCardSkeletonProps) {
  return (
    <div className="space-y-6">
      {/* Category skeleton */}
      <div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
          {Array.from({ length: count }).map((_, index) => (
            <Card key={index} className="relative group transition-all bg-card border-border">
              <CardHeader className="pb-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className="p-2 rounded-lg bg-muted/50 flex-shrink-0 mt-0.5">
                        <Skeleton className="w-6 h-6" />
                      </div>
                      <Skeleton className="h-6 w-32 flex-1" />
                    </div>
                    <div className="flex items-center gap-1 sm:gap-2">
                      <Skeleton className="h-8 w-8 sm:h-9 sm:w-9" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Skeleton className="h-6 w-16 flex-1" />
                    <Skeleton className="h-6 w-24 flex-1" />
                  </div>
                </div>
              </CardHeader>

              <CardContent className="pt-0">
                <Skeleton className="h-12 w-full mb-3 sm:mb-4" />

                <div className="space-y-3 sm:space-y-4">
                  <div className="flex flex-wrap gap-1 sm:gap-2">
                    <Skeleton className="h-5 w-12" />
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-5 w-10" />
                  </div>

                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="flex items-center gap-1">
                      <Skeleton className="w-3 h-3 sm:w-4 sm:h-4" />
                      <Skeleton className="h-4 w-20" />
                    </div>
                    <div className="flex items-center gap-1">
                      <Skeleton className="w-3 h-3 sm:w-4 sm:h-4" />
                      <Skeleton className="h-4 w-16" />
                    </div>
                  </div>

                  <Skeleton className="h-10 w-full" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}