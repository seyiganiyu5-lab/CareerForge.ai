import { notFound } from 'next/navigation';
import { organizationsEnabled } from '@/lib/enterprise/enabled';

export default function EnterpriseLayout({ children }: { children: React.ReactNode }) {
  if (!organizationsEnabled()) notFound();
  return children;
}
