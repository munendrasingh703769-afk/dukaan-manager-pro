'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

type AllowedRole = 'admin' | 'customer' | 'provider' | 'owner' | 'manufacturer';

function homeForRole(raw: string): string {
  const r = raw.toLowerCase();
  if (r === 'admin') return '/admin';
  if (r.includes('manufactur')) return '/manufacturer';
  if (r === 'owner') return '/owner';
  if (r.includes('provider')) return '/provider';
  return '/customer';
}

function matchesAllowed(raw: string, allowed: AllowedRole[]): boolean {
  const r = raw.toLowerCase();
  if (r === 'admin') return allowed.includes('admin');
  if (r.includes('manufactur')) return allowed.includes('manufacturer');
  if (r === 'owner') return allowed.includes('owner');
  if (r.includes('provider')) return allowed.includes('provider');
  return allowed.includes('customer');
}

export default function RoleGuard({
  allowed,
  children,
}: {
  allowed: AllowedRole[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace('/login');
        return;
      }
      const { data: prof } = await supabase
        .from('profiles')
        .select('role, user_type')
        .eq('id', user.id)
        .maybeSingle();
      const r1 = String(prof?.role || '').toLowerCase();
        const r2 = String(prof?.user_type || '').toLowerCase();
        const rawRole = (r1 === 'admin' || r2 === 'admin') ? 'admin' : (r2 || r1 || 'customer');
      if (!matchesAllowed(rawRole, allowed)) {
        router.replace(homeForRole(rawRole));
        return;
      }
      if (active) setOk(true);
    })();
    return () => { active = false; };
  }, [router, allowed]);

  if (!ok) {
    return <div className="min-h-screen flex items-center justify-center text-xs font-bold text-slate-600">Checking access...</div>;
  }
  return <>{children}</>;
}
