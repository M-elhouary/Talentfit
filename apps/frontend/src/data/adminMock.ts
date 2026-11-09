// Demo fixtures only. Replace with API data when administration is connected.
export const adminMetrics = [
  { label: 'Talents', value: 128 }, { label: 'Companies', value: 24 },
  { label: 'Challenges', value: 36 }, { label: 'Submissions', value: 92 },
];
export const adminMock = {
  users: [{ name: 'Amine El Fassi', detail: 'amine@example.com', status: 'Active' }, { name: 'Sara Bennani', detail: 'sara@example.com', status: 'Pending' }],
  companies: [{ name: 'Atlas Studio', detail: 'Software development', status: 'Verified' }],
  challenges: [{ name: 'Build a REST API', detail: 'Atlas Studio · Backend', status: 'Published' }],
  submissions: [{ name: 'REST API submission', detail: 'Amine El Fassi', status: 'In review' }],
  reports: [{ name: 'Challenge clarification', detail: 'Submitted by Sara Bennani', status: 'Open' }],
  audit: [{ name: 'Company verified', detail: 'Administrator · Atlas Studio', status: 'Success' }],
};
export type AdminSection = keyof typeof adminMock;
export const adminNavigation = [
  ['Dashboard', '/admin'], ['Users', '/admin/users'], ['Companies', '/admin/companies'],
  ['Challenges', '/admin/challenges'], ['Submissions', '/admin/submissions'],
  ['Reports', '/admin/reports'], ['Audit logs', '/admin/audit'], ['Settings', '/admin/settings'],
] as const;
