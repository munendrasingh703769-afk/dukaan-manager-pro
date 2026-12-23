"use client";
import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";
import { getCurrentBusinessId } from "@/lib/business";

export default function GlobalNotifications({ role }: { role: "customer" | "provider" }) {
  const [popup, setPopup] = useState<{ title: string; message: string; time: string } | null>(null);
  const [perm, setPerm] = useState<string>("granted");
  const audioUnlocked = useRef(false);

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

  const triggerAlert = (title: string, message: string) => {
    playAlertSound();
    const nowTime = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
    setPopup({ title, message, time: nowTime });
    setTimeout(() => setPopup(null), 9000);

    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.ready.then((reg) => {
          reg.showNotification(title, {
            body: message,
            icon: "/icon-512.png",
            badge: "/icon-512.png",
            vibrate: [300, 100, 300],
            requireInteraction: true,
          } as any);
        }).catch(() => {
          try { new Notification(title, { body: message, icon: "/icon-512.png" }); } catch {}
        });
      } else {
        try { new Notification(title, { body: message, icon: "/icon-512.png" }); } catch {}
      }
    }
  };

  const enableAlerts = async () => {
    playAlertSound();
    if (typeof window !== "undefined" && "Notification" in window) {
      const res = await Notification.requestPermission();
      setPerm(res);
      if (res === "granted") {
        triggerAlert("🔔 VyapaarSetu Alerts Chalu!", "Ab har update aur nayi listing ka notification sound ke sath milega.");
      }
    }
  };
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPerm(Notification.permission);
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const unlock = () => {
      if (!audioUnlocked.current) {
        audioUnlocked.current = true;
        try {
          const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioCtx) { const c = new AudioCtx(); c.resume(); }
        } catch {}
      }
    };
    window.addEventListener("touchstart", unlock, { once: true });
    window.addEventListener("click", unlock, { once: true });

    const supabase = createClient();
    let channel: any;

    const setup = async () => {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id || "";
      const bizId = role === "provider" ? getCurrentBusinessId() : "";

      channel = supabase.channel(`global-alerts-${role}-${Date.now()}`);

      // 1. Nayi Service Listing (Sabke liye)
      channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "services" }, (p: any) => {
        const s = p.new;
        if (s) triggerAlert("🆕 Naya Kaam / Service List Hua!", `${s.name || s.title || "Nayi Service"} ab VyapaarSetu par available hai.`);
      });

      // 2. Naya Product / Samaan Listing (Sabke liye)
      channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "products" }, (p: any) => {
        const pr = p.new;
        if (pr) triggerAlert("🛍️ Naya Product List Hua!", `${pr.name || pr.title || "Naya Samaan"} ₹${pr.price || ""} me available hai.`);
      });

      // 3. Service Bookings (Nayi booking ya status update)
      channel.on("postgres_changes", { event: "*", schema: "public", table: "service_bookings" }, (p: any) => {
        const b = p.new;
        if (!b) return;
        if (role === "provider" && bizId && (b.business_id === bizId || b.provider_business_id === bizId)) {
          if (p.eventType === "INSERT") triggerAlert("🔔 Nayi Service Booking!", `${b.customer_name || "Customer"} ne ${b.service_name || "service"} book ki hai.`);
          else if (p.eventType === "UPDATE") triggerAlert("🔄 Booking Status Update!", `${b.service_name || "Booking"} ka status ab '${b.status}' hai.`);
        }
        if (role === "customer" && uid && b.customer_id === uid && p.eventType === "UPDATE") {
          triggerAlert("🔔 Aapki Booking Update!", `${b.service_name || "Service"} ka status ab '${b.status}' ho gaya hai.`);
        }
      });

      // 4. Orders (Naya order ya status update)
      channel.on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (p: any) => {
        const o = p.new;
        if (!o) return;
        if (role === "provider" && bizId && o.business_id === bizId) {
          triggerAlert(p.eventType === "INSERT" ? "🛒 Naya Order Aaya!" : "📦 Order Status Update!", `Order #${String(o.id).slice(0, 6)} - Status: ${o.status || "Updated"}`);
        }
        if (role === "customer" && uid && o.customer_id === uid && p.eventType === "UPDATE") {
          triggerAlert("📦 Aapka Order Update!", `Aapke order ka status ab '${o.status}' ho gaya hai.`);
        }
      });

      // 5. Notifications Table (Har custom update ke liye)
      channel.on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications" }, (p: any) => {
        const n = p.new;
        if (!n) return;
        if ((role === "provider" && bizId && n.business_id === bizId) || (role === "customer" && uid && n.customer_id === uid)) {
          triggerAlert(n.title || "🔔 Naya Update", n.message || "Aapke liye ek naya notification aaya hai.");
        }
      });

      channel.subscribe();
    };

    setup();
    return () => { if (channel) supabase.removeChannel(channel); };
  }, [role]);

  return (
    <>
      {perm !== "granted" && (
        <div className="fixed bottom-20 right-4 z-[9998]">
          <button onClick={enableAlerts} className="bg-blue-600 text-white text-xs font-bold px-3.5 py-2 rounded-full shadow-lg flex items-center gap-1.5 animate-bounce">
            🔔 Sound & Phone Alerts On Karein
          </button>
        </div>
      )}
      {popup && (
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
      )}
    </>
  );
}
