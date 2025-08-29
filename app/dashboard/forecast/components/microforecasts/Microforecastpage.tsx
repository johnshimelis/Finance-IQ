"use client";

import React from "react";
import { ArrowLeft } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";

const MicroforecastPage: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Get the microforecast title from URL params
  const title = searchParams.get("title") || "Microforecast Details";

  const handleGoBack = () => {
    router.back();
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Sidebar with Go Back button */}
      <div className="w-30 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-200">
          <button
            onClick={handleGoBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeft size={20} />
            <span className="font-medium">Go back</span>
          </button>
        </div>
        
        {/* Additional sidebar content can go here */}
        <div className="flex-1 p-6">
          {/* Sidebar content placeholder */}
        </div>
      </div>

      {/* Main content area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="bg-white border-b border-gray-200 p-8">
          <h1 className="text-3xl font-bold text-gray-900">
            {title}
          </h1>
          <p className="text-gray-600 mt-2">
            Microforecast details and analysis
          </p>
        </div>

        {/* Main content */}
        <div className="flex-1 p-8">
          {/* Content area with Under Construction sign */}
          <div className="bg-white rounded-lg border border-gray-200 p-8">
            <div className="text-center">
              <div className="mb-8">
                <h2 className="text-8xl font-bold text-yellow-600 mb-4">
                  🚧
                </h2>
                <h1 className="text-6xl font-bold text-gray-800 mb-4">
                  UNDER CONSTRUCTION
                </h1>
                <p className="text-xl text-gray-600">
                  This page is being built with care and attention to detail
                </p>
              </div>
              
              <div className="mt-12 p-6 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-lg text-yellow-800 font-medium">
                  Coming soon with amazing features!
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MicroforecastPage;
