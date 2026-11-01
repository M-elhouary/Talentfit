import { cn } from './utils';

export function EmptyAdminData({ className = '' }: { className?: string }) {
 return <div className={cn('flex flex-col items-center justify-center rounded-md border border-dashed border-border p-8 text-center', className)}>
  <p className="text-sm text-muted-foreground">Data not available yet</p>
  <p className="mt-2 text-xs text-muted-foreground">Real data will appear once the service is connected.</p>
 </div>;
}
