"use client"

import React from 'react'

interface BlurryFeatureProps {
  children: React.ReactNode
  message?: string
  subMessage?: string | React.ReactNode
  className?: string
}

export default function BlurryFeature({ 
  children, 
  message = "Page under construction", 
  subMessage = "This feature is currently being developed",
  className = "" 
}: BlurryFeatureProps) {
  const isDemo = className === "hidden"
  
  return (
    <div className={`relative w-full ${isDemo  ?  "h-screen" : "h-full"}`}>
      {/* Original content */}
      <div className={`w-full ${isDemo ?   "h-screen overflow-hidden" :"h-full" }`}>
        {children}
      </div>
      
      {/* Blurred overlay */}
      <div className={`absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-[9999] ${isDemo? "" : "hidden"}`}>
        <div className="text-center p-8">
          <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
            <svg 
              className="w-8 h-8 text-muted-foreground" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" 
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-foreground mb-2">
            {message}
          </h3>
          <div className="text-sm text-muted-foreground">
            {subMessage}
          </div>
        </div>
      </div>
    </div>
  )
} 