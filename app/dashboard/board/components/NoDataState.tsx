import React from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Plus, FolderOpen } from "lucide-react";

interface NoDataStateProps {
  accountType: string;
  onAddAccountType: () => void;
}

export default function NoDataState({
  accountType,
  onAddAccountType
}: NoDataStateProps) {
  return (
    <Card className="border-dashed border-2 border-muted-foreground/25 bg-muted/10">
      <CardContent className="flex flex-col items-center justify-center py-12 px-6 text-center">
        <div className="rounded-full bg-muted p-4 mb-4">
          <FolderOpen className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">
          No dashboard found for {accountType} type
        </h3>
        <p className="text-muted-foreground mb-6 max-w-md">
          Get started by adding a new {accountType.toLowerCase()} type to your system.
        </p>
        <Button
          onClick={onAddAccountType}
          variant="outline"
          className="font-medium transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add {accountType} Type
        </Button>
      </CardContent>
    </Card>
  );
}