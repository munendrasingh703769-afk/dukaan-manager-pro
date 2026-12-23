import RoleGuard from "@/components/RoleGuard";
import GlobalNotifications from "@/components/GlobalNotifications";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <RoleGuard allowed={["customer"]}>
      <GlobalNotifications role="customer" />
      {children}
    </RoleGuard>
  );
}
