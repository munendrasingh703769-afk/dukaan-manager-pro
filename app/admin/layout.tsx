import RoleGuard from '@/components/RoleGuard';
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <RoleGuard allowed={['admin']}>{children}</RoleGuard>;
}
