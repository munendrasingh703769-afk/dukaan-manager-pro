export type AlertLevel = 'green' | 'red' | 'urgent' | 'critical' | 'expired';

export type SubscriptionDetails = {
  planCode: string;
  planName: string;
  status: 'Active' | 'Trial' | 'Expired' | 'Free';
  startDateFormatted: string;
  expiryDateFormatted: string;
  totalValidityDays: number;
  remainingDays: number;
  remainingMonths: number;
  alertLevel: AlertLevel;
  isExpired: boolean;
  isTrial: boolean;
  maxWorkers: number;
  maxBusinesses: number;
  caAccess: boolean;
  multiBranch: boolean;
};

function formatDateIN(dateObj: Date): string {
  return dateObj.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getAlertLevel(days: number, isExpired: boolean): AlertLevel {
  if (isExpired || days <= 0) return 'expired';
  if (days <= 5) return 'red';
  return 'green';
}
export async function getSubscriptionDetails(
  supabase: any,
  userId: string,
  roleType: 'owner' | 'provider' | 'customer' = 'owner'
): Promise<SubscriptionDetails> {
  const { data: subList } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', { ascending: false });

  const activeSub = (subList || []).find((s: any) => {
    const isAct = ['active', 'expired'].includes((s.status || '').toLowerCase());
    const code = (s.plan_code || '').toUpperCase();
    return roleType === 'customer' ? (isAct && code.startsWith('CUST_')) : (isAct && !code.startsWith('CUST_'));
  });

  const now = Date.now();
  const DAY_MS = 1000 * 60 * 60 * 24;

  if (roleType === 'customer') {
    if (!activeSub) {
      return {
        planCode: 'FREE', planName: 'Free Basic (Shopping & Khata)', status: 'Free',
        startDateFormatted: '-', expiryDateFormatted: 'Lifetime Free', totalValidityDays: 0,
        remainingDays: 0, remainingMonths: 0, alertLevel: 'green', isExpired: true, isTrial: false,
        maxWorkers: 0, maxBusinesses: 0, caAccess: false, multiBranch: false
      };
    }
    const code = (activeSub.plan_code || 'CUST_1M').toUpperCase();
    const daysMap: Record<string, number> = { CUST_1M: 30, CUST_3M: 90, CUST_6M: 180, CUST_12M: 365 };
    const namesMap: Record<string, string> = { CUST_1M: 'Monthly Plus (₹29)', CUST_3M: 'Quarterly Plus (₹79)', CUST_6M: 'Half-Yearly Plus (₹159)', CUST_12M: 'Yearly Gold Plus (₹299)' };
    const startObj = new Date(activeSub.current_period_start || activeSub.created_at || now);
    const expObj = activeSub.current_period_end ? new Date(activeSub.current_period_end) : new Date(startObj.getTime() + (daysMap[code] || 30) * DAY_MS);
    const diffMs = expObj.getTime() - now;
    const isExp = diffMs <= 0;
    const remDays = isExp ? 0 : Math.ceil(diffMs / DAY_MS);
    return {
      planCode: code, planName: namesMap[code] || 'Customer Plus Plan', status: isExp ? 'Expired' : 'Active',
      startDateFormatted: formatDateIN(startObj), expiryDateFormatted: formatDateIN(expObj),
      totalValidityDays: Math.max(1, Math.round((expObj.getTime() - startObj.getTime()) / DAY_MS)),
      remainingDays: remDays, remainingMonths: Math.floor(remDays / 30),
      alertLevel: getAlertLevel(remDays, isExp), isExpired: isExp, isTrial: false,
      maxWorkers: 0, maxBusinesses: 0, caAccess: false, multiBranch: false
    };
  }

  const startObj = activeSub ? new Date(activeSub.current_period_start || activeSub.created_at) : new Date();
  const expObj = activeSub?.current_period_end ? new Date(activeSub.current_period_end) : new Date(startObj.getTime() + 15 * DAY_MS);
  const diffMs = expObj.getTime() - now;
  const isExp = diffMs <= 0;
  const remDays = isExp ? 0 : Math.ceil(diffMs / DAY_MS);
  return {
    planCode: activeSub ? (activeSub.plan_code || 'BASIC').toUpperCase() : 'TRIAL',
    planName: activeSub ? 'Business Pro Plan' : 'Free Trial',
    status: isExp ? 'Expired' : (activeSub ? 'Active' : 'Trial'),
    startDateFormatted: formatDateIN(startObj), expiryDateFormatted: formatDateIN(expObj),
    totalValidityDays: Math.max(1, Math.round((expObj.getTime() - startObj.getTime()) / DAY_MS)),
    remainingDays: remDays, remainingMonths: Math.floor(remDays / 30),
    alertLevel: getAlertLevel(remDays, isExp), isExpired: isExp, isTrial: !activeSub,
    maxWorkers: 5, maxBusinesses: 2, caAccess: true, multiBranch: true
  };
}

export type PlanLimitConfig = { planName: string; maxWorkers: number; maxBusinesses: number; caAccess: boolean; multiBranch: boolean; isExpired: boolean; };
export async function getUserPlanLimits(supabase: any, userId: string): Promise<PlanLimitConfig> {
  const d = await getSubscriptionDetails(supabase, userId, 'owner');
  return { planName: d.planName, maxWorkers: d.maxWorkers, maxBusinesses: d.maxBusinesses, caAccess: d.caAccess, multiBranch: d.multiBranch, isExpired: d.isExpired };
}
