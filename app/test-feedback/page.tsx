import React from "react"
export default function TestFeedbackPage() {
  return (
    <div className="min-h-screen bg-muted p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-foreground mb-6">
          Test Feedback Page
        </h1>
        
        <div className="bg-card rounded-lg shadow-sm p-6 mb-6">
          <h2 className="text-xl font-semibold text-foreground mb-4">
            Feedback System Test
          </h2>
          <p className="text-muted-foreground mb-4">
            This page is used to test the sticky feedback button functionality. 
            You should see a floating feedback button in the bottom-right corner.
          </p>
          
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <h3 className="font-medium text-blue-800 dark:text-blue-300 mb-2">What to test:</h3>
              <ul className="text-sm text-blue-700 space-y-1">
                <li>• Check if the feedback button appears in the bottom-right corner</li>
                <li>• Click the button to open the feedback dialog</li>
                <li>• Verify the tips section shows 3 bullet points</li>
                <li>• Test the feedback type dropdown</li>
                <li>• Try submitting feedback</li>
              </ul>
            </div>
            
            <div className="p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <h3 className="font-medium text-green-800 dark:text-green-300 mb-2">Expected behavior:</h3>
              <ul className="text-sm text-green-700 space-y-1">
                <li>• Button should be blue, circular, with message icon</li>
                <li>• Dialog should have tips section with 3 bullet points</li>
                <li>• Form should include feedback type and description fields</li>
                <li>• Submit should show loading state and success toast</li>
              </ul>
            </div>
          </div>
        </div>
        
        <div className="bg-card rounded-lg shadow-sm p-6">
          <h2 className="text-xl font-semibold text-foreground mb-4">
            Page Content
          </h2>
          <p className="text-muted-foreground">
            This is some sample content to make the page scrollable and test that 
            the sticky feedback button remains in position. The button should stay 
            fixed in the bottom-right corner regardless of scrolling.
          </p>
          
          {/* Add some content to make the page scrollable */}
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="mt-4 p-4 bg-muted rounded-lg">
              <h3 className="font-medium text-foreground mb-2">
                Section {i + 1}
              </h3>
              <p className="text-muted-foreground">
                This is section {i + 1} to add content and make the page scrollable. 
                The sticky feedback button should remain visible at the bottom-right 
                corner even when scrolling through this content.
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
} 