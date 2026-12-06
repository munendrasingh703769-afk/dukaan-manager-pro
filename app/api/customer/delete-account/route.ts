import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.replace('Bearer ', '').trim();
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const reason = body?.reason || 'User requested account deletion';

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { data: { user }, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !user) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const { data: prof } = await supabaseAdmin.from('profiles').select('*').eq('id', user.id).single();

    await supabaseAdmin.from('deleted_accounts').insert([{
      user_id: user.id,
      full_name: prof?.full_name || user.user_metadata?.full_name || 'Customer',
      email: user.email || prof?.email || '',
      phone: prof?.phone || user.phone || '',
      role: prof?.role || 'customer',
      reason: `PENDING APPROVAL: ${reason}`
    }]);

    const { data: admins } = await supabaseAdmin.from('profiles').select('id').in('role', ['admin', 'owner', 'superadmin']);
    if (Array.isArray(admins) && admins.length > 0) {
      await supabaseAdmin.from('notifications').insert(
        admins.map((a: any) => ({
          user_id: a.id,
          customer_id: a.id,
          title: 'Account Deletion Request',
          message: `${prof?.full_name || user.email} ne account delete karne ki request bheji hai. Reason: ${reason}`,
          type: 'account_deletion_request'
        }))
      );
    }

    return NextResponse.json({ success: true, message: 'Aapki request Admin ke approval ke liye bhej di gayi hai.' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Request failed' }, { status: 500 });
  }
}
EOFcp app/api/customer/delete-account/route.ts app/api/customer/delete-account/route.ts.bak && cat << 'EOF' > app/api/customer/delete-account/route.ts
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get('authorization') || '';
    const token = authHeader.replace('Bearer ', '').trim();
    if (!token) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const reason = body?.reason || 'User requested account deletion';

    const supabaseAdmin = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const { data: { user }, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !user) return NextResponse.json({ error: 'Invalid session' }, { status: 401 });

    const { data: prof } = await supabaseAdmin.from('profiles').select('*').eq('id', user.id).single();

    await supabaseAdmin.from('deleted_accounts').insert([{
      user_id: user.id,
      full_name: prof?.full_name || user.user_metadata?.full_name || 'Customer',
      email: user.email || prof?.email || '',
      phone: prof?.phone || user.phone || '',
      role: prof?.role || 'customer',
      reason: `PENDING APPROVAL: ${reason}`
    }]);

    const { data: admins } = await supabaseAdmin.from('profiles').select('id').in('role', ['admin', 'owner', 'superadmin']);
    if (Array.isArray(admins) && admins.length > 0) {
      await supabaseAdmin.from('notifications').insert(
        admins.map((a: any) => ({
          user_id: a.id,
          customer_id: a.id,
          title: 'Account Deletion Request',
          message: `${prof?.full_name || user.email} ne account delete karne ki request bheji hai. Reason: ${reason}`,
          type: 'account_deletion_request'
        }))
      );
    }

    return NextResponse.json({ success: true, message: 'Aapki request Admin ke approval ke liye bhej di gayi hai.' });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Request failed' }, { status: 500 });
  }
}
