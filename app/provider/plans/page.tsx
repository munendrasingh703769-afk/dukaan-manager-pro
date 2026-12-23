'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { getCurrentBusinessId } from '@/lib/business';

type Plan = {
  id: string;
  plan_code: string;
  plan_name: string;
  price: number;
  duration_days: number;
  max_workers: number;
  max_services?: number;
  features: string[] | string | null;
};

export default function ProviderPlansPage() {
  const supabase = createClient();
  const [bizId, setBizId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  const [plans, setPlans] = useState<Plan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [upgrading, setUpgrading] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id || null;
      setUserId(uid);

      let activeId = getCurrentBusinessId();
      if (!activeId && uid) {
        const { data: b } = await supabase.from('businesses').select('id').eq('owner_id', uid).limit(1).maybeSingle();
        if (b?.id) {
          activeId = b.id;
          localStorage.setItem('current_business_id', b.id);
        }
      }
      setBizId(activeId);

      // 1. Fetch all available plans
      const { data: planData } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('is_active', true).gt('max_workers', 0).not('plan_code', 'ilike', 'CUST_%')
        .order('display_order', { ascending: true });
      if (planData) {
        const ownerPlans = planData.filter((p: any) => Number(p.max_workers) > 0 && !String(p.plan_code || "").toUpperCase().startsWith("CUST_"));
        setPlans(ownerPlans);
      }

      if (activeId) {
        // 2. Fetch current subscription
        const { data: subData } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('business_id', activeId)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        // 3. Fetch trial details from business
        const { data: bizData } = await supabase
          .from('businesses')
          .select('trial_start_date, trial_ends_at')
          .eq('id', activeId)
          .maybeSingle();

        if (subData) {
          setCurrentPlan({ ...subData, trial_ends_at: bizData?.trial_ends_at });
        } else if (bizData) {
          setCurrentPlan({ plan_code: 'trial', trial_ends_at: bizData.trial_ends_at });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleUpgrade = async (plan: Plan) => {
    if (plan.plan_code === currentPlan?.plan_code && currentPlan?.status === 'active') return;
    if (!confirm(`Kya aap ${plan.plan_name} (₹${plan.price}) kharidna chahte hain?`)) return;

    setUpgrading(true);
    try {
      const { data: authData } = await supabase.auth.getUser();
      const uid = authData?.user?.id || userId;
      let activeId = bizId || getCurrentBusinessId();

      if (!activeId && uid) {
        const { data: b } = await supabase.from('businesses').select('id').eq('owner_id', uid).limit(1).maybeSingle();
        activeId = b?.id || null;
      }

      if (!activeId) {
        alert('Business profile nahi mili! Pehle apni shop/business details save karein.');
        setUpgrading(false);
        return;
      }

      const endDate = new Date();
      endDate.setDate(endDate.getDate() + (Number(plan.duration_days) || 30));

      const { error } = await supabase.from('subscriptions').insert([{
        business_id: activeId,
        owner_id: uid,
        plan_code: plan.plan_code,
        status: 'pending',
        current_period_start: new Date().toISOString(),
        current_period_end: endDate.toISOString(),
        amount_paid: Number(plan.price) || 0,
        payment_method: 'manual',
        payment_ref: `TXN-${Date.now()}`
      }]);

      if (error) {
        alert('Error upgrading: ' + error.message);
      } else {
        alert('Plan Request Sent! Admin approval ke baad plan active ho jayega.');
        fetchData();
      }
    } catch (e: any) {
      alert('Error upgrading: ' + (e.message || 'Something went wrong'));
    } finally {
      setUpgrading(false);
    }
  };

  const getTrialDaysLeft = () => {
    if (!currentPlan?.trial_ends_at) return 7;
    const end = new Date(currentPlan.trial_ends_at).getTime();
    const now = Date.now();
    const days = Math.ceil((end - now) / (1000 * 3600 * 24));
    return days > 0 ? days : 0;
  };

  if (loading) return <div className="text-center py-20 font-bold text-blue-600">Loading Plans...</div>;

  const isTrial = currentPlan?.plan_code === 'trial' || !currentPlan;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Subscription & Plans</h1>
          <p className="text-sm text-gray-500">Manage your billing and upgrade your business</p>
        </div>

        <div className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-600 text-white rounded-full flex items-center justify-center text-2xl shadow-inner">
            👑
          </div>
          <div>
            <p className="text-xs text-blue-600 font-bold uppercase tracking-wider">Current Plan</p>
            <h3 className="text-lg font-black text-blue-900">
              {isTrial
                ? `Free Trial (${getTrialDaysLeft()} days left)`
                : `${plans.find(p => p.plan_code === currentPlan?.plan_code)?.plan_name || currentPlan?.plan_code} (${currentPlan?.status || 'active'})`}
            </h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isActive = currentPlan?.plan_code === plan.plan_code && currentPlan?.status === 'active';
          const isPending = currentPlan?.plan_code === plan.plan_code && currentPlan?.status === 'pending';
          const isPro = plan.plan_code === 'standard_1m' || plan.plan_code === 'premium_1m';
          const featureList = Array.isArray(plan.features)
            ? plan.features
            : typeof plan.features === 'string'
              ? plan.features.split(',').map(s => s.trim()).filter(Boolean)
              : [];

          return (
            <div
              key={plan.id}
              className={`bg-white rounded-3xl p-6 border-2 transition-all relative flex flex-col ${
                isPro ? 'border-blue-600 shadow-xl md:scale-105 z-10' : 'border-gray-100 shadow-sm hover:border-blue-200'
              }`}
            >
              {isPro && (
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-blue-600 text-white px-4 py-1 rounded-full text-xs font-bold tracking-wider uppercase">
                  Most Popular
                </div>
              )}

              <div className="text-center mb-6 border-b border-gray-100 pb-6">
                <h3 className="text-lg font-bold text-gray-800">{plan.plan_name}</h3>
                <div className="mt-2 flex justify-center items-baseline gap-1">
                  <span className="text-4xl font-black text-gray-900">₹{plan.price}</span>
                  <span className="text-sm text-gray-500 font-medium">/ {plan.duration_days} days</span>
                </div>
              </div>

              <ul className="space-y-3 flex-1 mb-6">
                {featureList.map((feature, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-gray-600">
                    <span className="text-green-500 font-bold mt-0.5">✓</span>
                    <span>{feature}</span>
                  </li>
                ))}
                <li className="flex items-start gap-2 text-sm text-gray-600">
                  <span className="text-green-500 font-bold mt-0.5">✓</span>
                  <span>Max {plan.max_workers} Workers &bull; Max {plan.max_services || plan.max_workers} Services/Kaam</span>
                </li>
              </ul>

              <button
                onClick={() => handleUpgrade(plan)}
                disabled={isActive || isPending || upgrading}
                className={`w-full py-3 rounded-xl font-bold text-sm transition ${
                  isActive
                    ? 'bg-emerald-100 text-emerald-700 cursor-default'
                    : isPending
                      ? 'bg-amber-100 text-amber-700 cursor-default'
                      : isPro
                        ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-md'
                        : 'bg-gray-900 text-white hover:bg-gray-800'
                }`}
              >
                {isActive
                  ? 'Current Active Plan'
                  : isPending
                    ? 'Approval Pending'
                    : upgrading
                      ? 'Processing...'
                      : 'Upgrade Now'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
