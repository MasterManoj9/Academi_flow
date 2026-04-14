import { useApp } from '@/context/AppContext';
import { CheckCircle, XCircle, Info } from 'lucide-react';
import { cn } from '@/utils/cn';

export function Toast() {
  const { toast } = useApp();

  if (!toast) return null;

  const icons = {
    success: <CheckCircle className="w-5 h-5 text-green-500" />,
    error: <XCircle className="w-5 h-5 text-red-500" />,
    info: <Info className="w-5 h-5 text-blue-500" />,
  };

  const bgColors = {
    success: 'bg-green-50 border-green-200',
    error: 'bg-red-50 border-red-200',
    info: 'bg-blue-50 border-blue-200',
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-4 fade-in duration-300">
      <div className={cn(
        'flex items-center gap-3 px-4 py-3 rounded-lg border shadow-lg',
        bgColors[toast.type]
      )}>
        {icons[toast.type]}
        <span className="text-sm font-medium text-gray-800">{toast.message}</span>
      </div>
    </div>
  );
}
