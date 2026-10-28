import { Search, Download } from 'lucide-react';
import { Button } from './ui/button';
import { sectionInfo, type SectionKey } from './sections';
import { EmptyAdminData } from './shared';

const columns: Record<SectionKey, { key: string; label: string }[]> = {
 users: [{key:'name',label:'User'},{key:'email',label:'Email address'},{key:'role',label:'Role'},{key:'date',label:'Registered'},{key:'status',label:'Status'}],
 companies: [{key:'name',label:'Company'},{key:'category',label:'Industry'},{key:'email',label:'Contact email'},{key:'count',label:'Active challenges'},{key:'date',label:'Registered'},{key:'status',label:'Verification'}],
 challenges: [{key:'name',label:'Challenge'},{key:'company',label:'Company'},{key:'difficulty',label:'Difficulty'},{key:'count',label:'Submissions'},{key:'date',label:'Created'},{key:'status',label:'Status'}],
 submissions: [{key:'name',label:'Talent'},{key:'target',label:'Challenge'},{key:'company',label:'Company'},{key:'date',label:'Submitted'},{key:'score',label:'Score'},{key:'status',label:'Evaluation'}],
 reports: [{key:'name',label:'Reported issue'},{key:'target',label:'Reported item'},{key:'priority',label:'Priority'},{key:'date',label:'Reported'},{key:'reviewer',label:'Assigned reviewer'},{key:'status',label:'Status'}],
 audit: [{key:'name',label:'Administrator'},{key:'action',label:'Action'},{key:'target',label:'Target resource'},{key:'date',label:'Date & time'},{key:'status',label:'Result'}],
};
export function Management({ section }: { section: SectionKey }) {
 const info = sectionInfo[section];
 return <>
  <div className="flex items-start justify-between gap-4">
   <div><p className="mb-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">PLATFORM MANAGEMENT</p><h1 className="text-[27px] font-semibold">{info.title}<span className="text-primary">.</span></h1><p className="mt-2 text-xs text-muted-foreground">{info.description}</p></div>
   <Button variant="outline" size="sm" disabled><Download />Export {section === 'audit' ? 'logs' : section}</Button>
  </div>
  <div className="mt-7 grid grid-cols-3 gap-4">
   {[`Total ${section === 'audit' ? 'events' : section}`, section === 'audit' ? 'Failed events' : 'Awaiting attention'].map(label => <div key={label} className="border-l-2 border-primary py-1 pl-4"><p className="text-[11px] text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">—</p></div>)}
   <div className="border-l-2 border-cyan py-1 pl-4"><p className="text-[11px] text-muted-foreground">Workspace</p><p role="status" className="mt-3 text-sm text-muted-foreground">Awaiting data</p></div>
  </div>
  <div className="mt-8 border-y border-border py-4">
   <div className="flex h-9 w-[260px] items-center gap-2 rounded-md border border-input bg-field px-3 opacity-50"><Search className="h-4 w-4 shrink-0 text-muted-foreground" /><input disabled aria-label={`Search ${section}`} placeholder={`Search ${section}…`} className="w-full bg-transparent text-xs outline-none" /></div>
  </div>
  <h2 className="mt-5 text-sm font-medium">All {section === 'audit' ? 'events' : section}</h2>
  <div className="mt-4 overflow-x-auto"><table className="admin-table w-full min-w-[760px] text-left"><thead><tr>{columns[section].map(column => <th key={column.key}>{column.label}</th>)}<th>Actions</th></tr></thead><tbody><tr><td colSpan={columns[section].length + 1}><EmptyAdminData className="my-6 min-h-[180px]" /></td></tr></tbody></table></div>
 </>;
}
