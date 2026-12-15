import RoleGuard from '@/components/RoleGuard';
export default function ManufacturerLayout({ children }: { children: React.ReactNode }) {
  return <RoleGuard allowed={['manufacturer']}>{children}</RoleGuard>;
}
