import { NextResponse } from "next/server";
import * as webpush from "web-push";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const pubKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    const privKey = process.env.VAPID_PRIVATE_KEY;
    const subject = process.env.VAPID_SUBJECT || "mailto:munendrasingh703769@gmail.com";

    if (!pubKey || !privKey) {
      return NextResponse.json({ error: "VAPID keys missing" }, { status: 500 });
    }

    webpush.setVapidDetails(subject, pubKey, privKey);

    const body = await req.json();
    const { title, message, url = "/", targetRole, targetBusinessId, targetUserId } = body;

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );

    let query = supabase.from("push_subscriptions").select("*");
    if (targetRole) query = query.eq("role", targetRole);
    if (targetBusinessId) query = query.eq("business_id", targetBusinessId);
    if (targetUserId) query = query.eq("user_id", targetUserId);

    const { data: subs } = await query;
    if (!subs || subs.length === 0) {
      return NextResponse.json({ sent: 0 });
    }

    const payload = JSON.stringify({ title, body: message, url });
    let sent = 0;

    await Promise.all(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            payload
          );
          sent++;
        } catch (err: any) {
          if (err?.statusCode === 410 || err?.statusCode === 404) {
            await supabase.from("push_subscriptions").delete().eq("id", sub.id);
          }
        }
      })
    );

    return NextResponse.json({ sent });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
