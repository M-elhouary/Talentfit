export type SectionKey = 'users' | 'companies' | 'challenges' | 'submissions' | 'reports' | 'audit';
export const sectionInfo: Record<SectionKey, { title: string; description: string }> = {
 users: { title: 'Users', description: 'Manage accounts and the people behind the talent.' },
 companies: { title: 'Companies', description: 'Manage organizations, verification, and hiring activity.' },
 challenges: { title: 'Challenges & Labs', description: 'Review technical challenges and keep quality at the forefront.' },
 submissions: { title: 'Submissions', description: 'A clear view of challenge submissions and evaluations.' },
 reports: { title: 'Reports & Moderation', description: 'Keep TalentFit a safe, trusted place to grow.' },
 audit: { title: 'Audit Logs', description: 'A transparent record of administrative activity.' },
};
