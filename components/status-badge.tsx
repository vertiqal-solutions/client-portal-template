import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type InvoiceStatus = 'Late' | 'Sent' | 'Paid';
type TaskStatus = 'Todo' | 'In progress' | 'Done';

interface StatusBadgeProps {
  status?: InvoiceStatus | TaskStatus;
  variant?: 'default' | 'sm';
}

const statusConfig: Record<
  InvoiceStatus | TaskStatus,
  { label: string; className: string }
> = {
  Late: {
    label: 'Late',
    className: 'bg-red-500/10 text-red-500 hover:bg-red-500/20',
  },
  Sent: {
    label: 'Sent',
    className: 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20',
  },
  Paid: {
    label: 'Paid',
    className: 'bg-green-500/10 text-green-500 hover:bg-green-500/20',
  },
  Todo: {
    label: 'To Do',
    className: 'bg-gray-500/10 text-gray-500 hover:bg-gray-500/20',
  },
  'In progress': {
    label: 'In Progress',
    className: 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20',
  },
  Done: {
    label: 'Done',
    className: 'bg-green-500/10 text-green-500 hover:bg-green-500/20',
  },
};

export function StatusBadge({ status, variant = 'default' }: StatusBadgeProps) {
  // Fallback to 'Sent' if status is undefined or not found
  const config =
    status && statusConfig[status]
      ? statusConfig[status]
      : statusConfig['Sent'];

  return (
    <Badge
      variant="outline"
      className={cn(config.className, variant === 'sm' && 'text-xs px-2 py-0')}
    >
      {config.label}
    </Badge>
  );
}
