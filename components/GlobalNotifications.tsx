"use client";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getCurrentBusinessId } from "@/lib/business";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) outputArray[i] = rawData.charCodeAt(i);
  return outputArray;
}

export default function GlobalNotifications({ role }: { role: "customer" | "provider" }) {
  const [popup, setPopup] = useState<{ title: string; message: string; time: string } | null>(null);

  const playAlertSound = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      if (ctx.state === "suspended") ctx.resume();
      const tone = (freq: number, start: number, dur: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
        gain.gain.setValueAtTime(0.25, ctx.currentTime + start);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + start);
        osc.stop(ctx.currentTime + start + dur);
      };
      tone(880, 0, 0.15);
      tone(1174, 0.16, 0.25);
    } catch {}
  };

  const showForegroundAlert = (title: string, message: string, url = "/") => {
    playAlertSound();
    const nowTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    setPopup({ title, message, time: nowTime });
    setTimeout(() => setPopup(null), 8000);

    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted" && "serviceWorker" in navigator) {
      navigator.serviceWorker.ready.then((reg) => {
        reg.showNotification(title, {
          body: message,
          icon: "/icon-512.png",
          badge: "/icon-512.png",
          vibrate: [300, 100, 300],
          data: { url },
          requireInteraction: true,
        } as any);
      }).catch(() => {});
    }
  };

  useEffect(() => {
    const supabase = createClient();
    let channel: any;

    const initPushAndRealtime = async () => {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id || "";
      const bizId = role === "provider" ? getCurrentBusinessId() : null;

      // 1. Auto Register Phone for Background Web Push (Flipkart style)
      if (typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && uid) {
        try {
          const reg = await navigator.serviceWorker.register("/sw.js?v=2", { updateViaCache: "none" }).then(r => r.update());
          let perm = Notification.permission;
          if (perm === "default") perm = await Notification.requestPermission();
          if (perm === "granted" && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
            let sub = await reg.pushManager.getSubscription();
            if (!sub) {
              sub = await reg.pushManager.subscribe({
                userVisibleOnly: true,
                applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY),
              });
            }
            const subJson = sub.toJSON();
            if (subJson.endpoint && subJson.keys?.p256dh && subJson.keys?.auth) {
              await supabase.from("push_subscriptions").upsert(
                {
                  user_id: uid,
                  business_id: bizId || null,
                  role,
                  endpoint: subJson.endpoint,
                  p256dh: subJson.keys.p256dh,
                  auth: subJson.keys.auth,
                },
                { onConflict: "endpoint" }
              );
            }
          }
        } catch {}
      }

      // 2. Realtime Listeners + Background Push Trigger
      channel = supabase.channel(`vyapaar-push-${role}-${Date.now()}`);

      channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "services" }, (p: any) => {
        const s = p.new;
        if (!s) return;
        const t = "🆕 Naya Kaam / Service List Hua!";
        const m = `${s.name || s.title || "Nayi Service"} ab VyapaarSetu par available hai.`;
        if (role === "customer") showForegroundAlert(t, m, "/customer");
        if (role === "provider" && bizId && s.business_id === bizId) {
          fetch("/api/push/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: t, message: m, url: "/customer", targetRole: "customer" }) }).catch(() => {});
        }
      });

      channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "products" }, (p: any) => {
        const pr = p.new;
        if (!pr) return;
        const t = "🛍️ Naya Product List Hua!";
        const m = `${pr.name || pr.title || "Naya Samaan"} ₹${pr.price || ""} me available hai.`;
        if (role === "customer") showForegroundAlert(t, m, "/customer/shop");
        if (role === "provider" && bizId && pr.business_id === bizId) {
          fetch("/api/push/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: t, message: m, url: "/customer/shop", targetRole: "customer" }) }).catch(() => {});
        }
      });

      channel.on("postgres_changes", { event: "*", schema: "public", table: "service_bookings" }, (p: any) => {
        const b = p.new;
        if (!b) return;
        if (role === "provider" && bizId && (b.business_id === bizId || b.provider_business_id === bizId)) {
          if (p.eventType === "INSERT") showForegroundAlert("🔔 Nayi Service Booking!", `${b.customer_name || "Customer"} ne ${b.service_name || "service"} book ki hai.`, "/provider/bookings");
          else if (p.eventType === "UPDATE") showForegroundAlert("🔄 Booking Status Update!", `${b.service_name || "Booking"} ka status ab '${b.status}' hai.`, "/provider/bookings");
        }
        if (role === "customer" && uid && b.customer_id === uid) {
          if (p.eventType === "INSERT") {
            fetch("/api/push/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: "🔔 Nayi Service Booking!", message: `${b.customer_name || "Customer"} ne ${b.service_name || "service"} book ki hai.`, url: "/provider/bookings", targetRole: "provider", targetBusinessId: b.business_id || b.provider_business_id }) }).catch(() => {});
          } else if (p.eventType === "UPDATE") {
            showForegroundAlert("🔔 Aapki Booking Update!", `${b.service_name || "Service"} ka status ab '${b.status}' ho gaya hai.`, "/customer/bookings");
          }
        }
      });

      channel.on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (p: any) => {
        const o = p.new;
        if (!o) return;
        if (role === "provider" && bizId && o.business_id === bizId) {
          showForegroundAlert(p.eventType === "INSERT" ? "🛒 Naya Order Aaya!" : "📦 Order Status Update!", `Order #${String(o.id).slice(0, 6)} - Status: ${o.status || "Updated"}`, "/provider/orders");
        }
        if (role === "customer" && uid && o.customer_id === uid && p.eventType === "UPDATE") {
          showForegroundAlert("📦 Aapka Order Update!", `Aapke order ka status ab '${o.status}' ho gaya hai.`, "/customer/orders");
        }
      });

      channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, (p: any) => {
        const n = p.new;
        if (!n) return;
        if ((role === "provider" && bizId && n.business_id === bizId) || (role === "customer" && uid && n.customer_id === uid)) {
          showForegroundAlert(n.title || "🔔 Naya Update", n.message || "Aapke liye ek naya notification aaya hai.", "/");
        }
      });

      channel.subscribe();
    };

    initPushAndRealtime();
    return () => { if (channel) supabase.removeChannel(channel); };
  }, [role]);

  if (!popup) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 w-[92%] max-w-md z-[9999] bg-slate-900 text-white p-4 rounded-2xl shadow-2xl border border-blue-500/40 flex items-start justify-between gap-3">
      <div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-extrabold text-amber-400">{popup.title}</span>
          <span className="text-[10px] text-slate-400">{popup.time}</span>
        </div>
        <p className="text-xs text-slate-200 mt-1">{popup.message}</p>
      </div>
      <button onClick={() => setPopup(null)} className="text-slate-400 hover:text-white text-sm font-bold px-1.5">✕</button>
    </div>
  );
}
