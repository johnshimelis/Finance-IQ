import React from 'react';
import { Loader2, FileText } from 'lucide-react';

interface DownloadingIndicatorProps {
  isVisible: boolean;
  message?: string;
  subMessage?: string;
}

export default function DownloadingIndicator({ 
  isVisible, 
  message = "Downloading PDF", 
  subMessage = "Please wait..." 
}: DownloadingIndicatorProps) {
  if (!isVisible) return null;

  return (
    <div className="fixed top-4 right-4 z-50 flex items-center gap-3 bg-gradient-to-r from-blue-600 to-blue-700 dark:from-blue-700 dark:to-blue-800 text-white px-4 py-3 rounded-full shadow-xl border border-blue-500/20 dark:border-blue-400/20 backdrop-blur-sm downloading-indicator">
      <div className="relative">
        <Loader2 className="w-5 h-5 animate-spin text-blue-100 dark:text-blue-200" />
        <div className="absolute inset-0 w-5 h-5 border-2 border-blue-300 dark:border-blue-200 border-t-transparent rounded-full animate-ping opacity-20"></div>
      </div>
      <div className="flex flex-col">
        <span className="text-sm font-semibold">{message}</span>
        {/* <span className="text-xs text-blue-100">{subMessage}</span> */}
      </div>
      <FileText className="w-4 h-4 text-blue-200 dark:text-blue-100 animate-pulse" />

      {/* Progress bar animation */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-400/30 dark:bg-blue-300/20 rounded-b-full overflow-hidden">
        <div className="h-full bg-blue-200 dark:bg-blue-100" style={{
          animation: 'progress 2s ease-in-out infinite'
        }}></div>
      </div>

      {/* Subtle glow effect */}
      <div className="absolute inset-0 rounded-full bg-blue-400/10 dark:bg-blue-300/10 animate-pulse"></div>
    </div>
  );
}