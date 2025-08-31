'use client';

interface PlaceholderProps {
  title: string;
  icon?: React.ReactNode;
}

export default function Placeholder({ title, icon }: PlaceholderProps) {
  return (
    <div className="flex flex-col items-center justify-center h-64 bg-card rounded-lg shadow-sm border border-border p-6">
      {icon && <div className="mb-4 text-muted-foreground">{icon}</div>}
      <h2 className="text-xl font-medium text-foreground mb-2">{title}</h2>
      <p className="text-muted-foreground text-center max-w-md">
        This feature is coming soon. We're working hard to bring you the best financial management tools.
      </p>
      
      <button className="mt-6 px-4 py-2 bg-blue-50 dark:bg-blue-900/200 text-white rounded-md hover:bg-blue-600 transition-colors">
        Get Notified When Ready
      </button>
    </div>
  );
} 
