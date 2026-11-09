import { useState } from 'react';
import Management from '../components/Management';
import { adminMetrics, adminMock, adminNavigation, type AdminSection } from '../data/adminMock';

export default function AdminPage() {
  const params = new URLSearchParams(window.location.search);
  const initialSection = params.get('section') || window.location.pathname.split('/')[2] || 'dashboard';
  const [section, setSection] = useState(initialSection);
  const isManagement = Object.prototype.hasOwnProperty.call(adminMock, section);
  const title = adminNavigation.find(([, href]) => href === `/admin/${section}`)?.[0] || 'Administration';

  function changeSection(value: string) {
    setSection(value);
    window.history.replaceState(null, '', value === 'dashboard' ? '/admin' : `/admin?section=${value}`);
  }

  return (
    <>
      <h1>Administration</h1>
      <p>Demo data</p>
      <nav className="actions admin-nav" aria-label="Administration sections">
        {adminNavigation.map(([label, href]) => {
          const value = href.split('/')[2] || 'dashboard';
          return <button key={value} type="button" className="secondary" aria-pressed={section === value} onClick={() => changeSection(value)}>{label}</button>;
        })}
      </nav>
      {section === 'dashboard' && (
        <section>
          <h2>Platform overview</h2>
          <ul>{adminMetrics.map(item => <li key={item.label}>{item.label}: <strong>{item.value}</strong></li>)}</ul>
          <p>Select a section above to view the records.</p>
        </section>
      )}
      {isManagement && <Management key={section} section={section as AdminSection} title={title} />}
      {section === 'settings' && <section><h2>Settings</h2><p>Settings will become available when the administration API is connected.</p></section>}
      {!isManagement && section !== 'dashboard' && section !== 'settings' && <section><h2>Section not found</h2><button onClick={() => changeSection('dashboard')}>Back to overview</button></section>}
    </>
  );
}
