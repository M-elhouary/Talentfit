import { Users, Building2, Code2, ClipboardCheck, Download } from 'lucide-react';
import { Button } from './ui/button';
import { EmptyAdminData } from './shared';

const metrics = [
 { label: 'Total Talents', icon: Users, tone: 'text-primary bg-primary/10' },
 { label: 'Registered Companies', icon: Building2, tone: 'text-cyan bg-cyan/10' },
 { label: 'Active Challenges', icon: Code2, tone: 'text-violet bg-violet/10' },
 { label: 'Pending Reviews', icon: ClipboardCheck, tone: 'text-warning bg-warning/10' },
];

export function Overview() {
 return <>
  <div className="mb-7 flex items-start justify-between gap-4">
   <div>
    <p className="mb-2 text-[11px] text-muted-foreground">YOUR PLATFORM, AT A GLANCE</p>
    <h1 className="text-[27px] font-semibold">Platform Overview<span className="text-primary">.</span></h1>
    <p className="mt-2 text-xs text-muted-foreground">Monitor activity, manage users, and keep TalentFit running smoothly.</p>
   </div>
   <Button variant="outline" size="sm" disabled><Download />Export</Button>
  </div>
  <p role="status" className="mb-6 text-xs text-muted-foreground">Platform data is not available yet.</p>
  <section className="grid grid-cols-4 gap-4" aria-label="Platform metrics">
   {metrics.map(metric => <div key={metric.label} className="rounded-md border border-border bg-card p-5">
    <div className="flex items-center justify-between"><span className="text-xs text-muted-foreground">{metric.label}</span><span className={`flex h-8 w-8 items-center justify-center rounded-md ${metric.tone}`}><metric.icon className="h-4 w-4" /></span></div>
    <p className="mt-3 text-[30px] font-semibold" aria-label={`${metric.label}: unavailable`}>—</p>
    <p className="mt-2 text-[10px] text-muted-foreground">Awaiting data</p>
   </div>)}
  </section>
  <div className="mt-6 grid grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)] gap-6">
   {['Platform Activity', 'New Registrations', 'Recent Activity', 'Pending Actions', 'User Distribution', 'Companies Awaiting Verification'].map(title => <section key={title}>
    <h2 className="mb-4 text-sm font-semibold">{title}</h2>
    <EmptyAdminData className="min-h-[180px]" />
   </section>)}
  </div>
 </>;
}
