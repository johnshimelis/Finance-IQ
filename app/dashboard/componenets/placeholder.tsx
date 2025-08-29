'use client';

interface PlaceholderProps {
  title: string;
  icon?: React.ReactNode;
}

export default function Placeholder({ title, icon }: PlaceholderProps) {
  return (
    <div className="flex flex-col items-center justify-center h-64 bg-white rounded-lg shadow-sm border border-gray-200 p-6">
      {icon && <div className="mb-4 text-gray-400">{icon}</div>}
      <h2 className="text-xl font-medium text-gray-700 mb-2">{title}</h2>
      <p className="text-gray-500 text-center max-w-md">
        This feature is coming soon. We're working hard to bring you the best financial management tools.
      </p>
      
      <button className="mt-6 px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors">
        Get Notified When Ready
      </button>
    </div>
  );
} 
