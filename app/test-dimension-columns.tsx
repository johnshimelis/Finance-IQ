"use client";

import React, { useState } from "react";
import { AnalysisFilterProvider } from "./dashboard/board/contexts/AnalysisFilterContext";
import ElegantFilterDropdown from "./dashboard/board/components/ElegantFilterDropdown";

export default function TestDimensionColumns() {
  return (
    <AnalysisFilterProvider>
      <div className="p-8">
        <h1 className="text-2xl font-bold mb-4">Test Dimension Columns</h1>
        <div className="space-y-4">
          <ElegantFilterDropdown tableType="incomeStatement" />
        </div>
      </div>
    </AnalysisFilterProvider>
  );
}
