import { useState } from 'react';
import { Globe2, Users, Bell, LockKeyhole, Info, Save } from 'lucide-react';
import { Button } from './ui/button';
import { EmptyAdminData } from './shared';

const sections = [{name:'General',icon:Globe2},{name:'Accounts',icon:Users},{name:'Notifications',icon:Bell},{name:'Security',icon:LockKeyhole},{name:'Platform information',icon:Info}];

export function Settings() {
 const [tab, setTab] = useState('General');
 return <>
  <p className="mb-2 text-[10px] uppercase tracking-[0.12em] text-muted-foreground">WORKSPACE CONFIGURATION</p>
  <h1 className="text-[27px] font-semibold">Platform Settings<span className="text-primary">.</span></h1>
  <p className="mt-2 text-xs text-muted-foreground">Manage platform preferences and administrative policies.</p>
  <div className="mt-7 grid grid-cols-[200px_minmax(0,1fr)] gap-7">
   <nav className="flex flex-col gap-1">{sections.map(section => <Button key={section.name} variant="ghost" onClick={() => setTab(section.name)} className={`justify-start text-xs ${tab === section.name ? 'bg-primary/10 text-primary' : 'text-muted-foreground'}`}><section.icon />{section.name}</Button>)}</nav>
   <section className="max-w-2xl"><h2 className="mb-5 text-base font-semibold">{tab}</h2><EmptyAdminData className="min-h-[180px]" /><div className="mt-5 flex justify-end"><Button size="sm" disabled><Save />Save changes</Button></div></section>
  </div>
 </>;
}
