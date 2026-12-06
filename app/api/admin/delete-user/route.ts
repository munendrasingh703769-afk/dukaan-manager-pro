import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const { userId, reason } = await req.json();
    if (!userId) return NextResponse.json({ error: 'User ID missing' }, { status: 400 });

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { data: prof } = await supabaseAdmin.from('profiles').select('*').eq('id', userId).single();

    if (prof) {
      await supabaseAdmin.from('deleted_accounts').insert([{
        user_id: userId,
        full_name: prof.full_name || 'User',
        email: prof.email || '',
        phone: prof.phone || '',
        role: prof.role || 'customer',
        reason: reason || 'Deleted by Admin'
      }]);
    }

    await supabaseAdmin.from('notifications').delete().or(`user_id.eq.${userId},customer_id.eq.${userId}`);
    await supabaseAdmin.from('businesses').delete().eq('owner_id', userId);
    await supabaseAdmin.from('profiles').delete().eq('id', userId);
    
    const { error: authErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (authErr) return NextResponse.json({ error: authErr.message }, { status: 500 });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Delete failed' }, { status: 500 });
  }
}
