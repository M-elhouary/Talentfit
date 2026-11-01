import { useEffect } from 'react';
import '../../../styles/admin.css';
import { AdminShell } from './AdminShell';
import { Overview } from './Overview';
import { Management } from './Management';
import { Settings } from './Settings';
import { sectionInfo, type SectionKey } from './sections';
import { Link, useAdminPath } from './navigation';

export default function AdminApp() {
  const path = useAdminPath().replace(/\/+$/, '');
  const section = path.slice('/admin/'.length);
  const isManagement = Object.prototype.hasOwnProperty.call(sectionInfo, section);
  const title = isManagement ? sectionInfo[section as SectionKey].title : section === 'settings' ? 'Platform Settings' : 'Dashboard';

  useEffect(() => {
    document.title = `${title} — TalentFit Admin`;
  }, [title]);

  return <AdminShell>
    {path === '/admin' ? <Overview /> : isManagement ? <Management key={section} section={section as SectionKey} /> : section === 'settings' ? <Settings /> : <div><h1 className="text-2xl font-semibold">Page not found</h1><Link to="/admin" className="mt-4 inline-block text-primary">Back to dashboard</Link></div>}
  </AdminShell>;
}
