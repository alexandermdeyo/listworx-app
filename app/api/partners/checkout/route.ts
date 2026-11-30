import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { createStripeServerClient } from '@/lib/stripe-server';
import { BASE_URL } from '@/lib/server/notify';
import { annualPlanFor, FOUNDING_LIMIT, normalizePartnerPlan, PARTNER_PLANS } from '@/lib/partners/pricing';
import { safePartnerLink } from '@/lib/partners/rules';

export const dynamic = 'force-dynamic';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** GET -> which annual price is open now (founding while spots remain). */
export async function GET() {
  const db = createSupabaseAdminClient();
  const { count } = await db.from('partner_orders').select('id', { count: 'exact', head: true }).eq('plan', 'founding_annual').eq('status', 'paid');
  const paid = count || 0;
  return NextResponse.json({ annualPlan: annualPlanFor(paid), foundingSpotsLeft: Math.max(0, FOUNDING_LIMIT - paid) });
}

/**
 * POST { plan: 'annual' | 'monthly', company, contactName, email, phone, website }
 * -> Stripe Checkout URL for the Partner Package. The annual price is decided
 * here (founding or standard), never by the browser.
 */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}));
  const company = String(body.company || '').trim().slice(0, 120);
  const contactName = String(body.contactName || '').trim().slice(0, 120);
  const email = String(body.email || '').trim().toLowerCase().slice(0, 200);
  const phone = String(body.phone || '').trim().slice(0, 40) || null;
  const website = body.website ? safePartnerLink(String(body.website)) : null;
  if (!company || !contactName || !EMAIL.test(email)) {
    return NextResponse.json({ error: 'Please fill in your company, your name and a valid email.' }, { status: 400 });
  }

  const db = createSupabaseAdminClient();
  let plan = normalizePartnerPlan(body.plan === 'monthly' ? 'monthly' : null);
  if (!plan) {
    const { count } = await db.from('partner_orders').select('id', { count: 'exact', head: true }).eq('plan', 'founding_annual').eq('status', 'paid');
    plan = annualPlanFor(count || 0);
  }
  const p = PARTNER_PLANS[plan];

  const { data: order, error } = await db
    .from('partner_orders')
    .insert({ plan, amount_cents: p.amountCents, company_name: company, contact_name: contactName, contact_email: email, phone, website })
    .select('id')
    .single();
  if (error || !order) return NextResponse.json({ error: 'Could not start checkout. Please try again.' }, { status: 500 });

  try {
    const stripe = createStripeServerClient();
    const session = await stripe.checkout.sessions.create(
      {
        mode: 'subscription',
        customer_email: email,
        client_reference_id: order.id,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: 'usd',
              unit_amount: p.amountCents,
              recurring: { interval: p.interval },
              product_data: { name: `ListWorx ${p.label}`, description: `${company}: ListWorx partner placement` },
            },
          },
        ],
        metadata: { kind: 'partner_order', partner_order_id: order.id, plan },
        subscription_data: { metadata: { kind: 'partner_order', partner_order_id: order.id, plan } },
        success_url: `${BASE_URL}/become-a-supplier-partner?partner_paid=1`,
        cancel_url: `${BASE_URL}/become-a-supplier-partner?partner_canceled=1#pricing`,
      },
      { idempotencyKey: `partner-order-${order.id}` },
    );
    await db.from('partner_orders').update({ stripe_checkout_session_id: session.id }).eq('id', order.id);
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error('[partners/checkout]', err);
    await db.from('partner_orders').update({ status: 'expired' }).eq('id', order.id);
    return NextResponse.json({ error: 'Could not start checkout. Please try again or email adeyo@listworx.co.' }, { status: 500 });
  }
}
