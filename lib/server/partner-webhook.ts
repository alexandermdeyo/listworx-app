import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { notifyAdmin, brandedEmail, detailRows, BASE_URL } from '@/lib/server/notify';
import { ensurePartnerLogin, sendPartnerSignInEmail } from '@/lib/server/partner-access';
import { PARTNER_PLANS, normalizePartnerPlan } from '@/lib/partners/pricing';

export const isPartnerSession = (obj: any) => obj?.metadata?.kind === 'partner_order';

/**
 * A Partner Package checkout was paid. Marks the order paid exactly once,
 * creates the partner's listing (hidden until their logo is in and you make it
 * visible), gives their contact a partner-dashboard login, and tells you.
 */
export async function handlePartnerCheckoutCompleted(session: any) {
  if (session.payment_status !== 'paid') {
    console.warn('[partner-webhook] completed but not paid', session.id, session.payment_status);
    return;
  }
  const db = createSupabaseAdminClient();
  const orderId = session.metadata?.partner_order_id || session.client_reference_id;
  const { data: order } = await db
    .from('partner_orders')
    .update({
      status: 'paid',
      paid_at: new Date().toISOString(),
      stripe_subscription_id: typeof session.subscription === 'string' ? session.subscription : session.subscription?.id || null,
      stripe_customer_id: typeof session.customer === 'string' ? session.customer : session.customer?.id || null,
    })
    .eq('id', orderId)
    .eq('status', 'pending')
    .select('*')
    .maybeSingle();
  if (!order) return; // already handled by an earlier delivery (or no such order)

  const plan = normalizePartnerPlan(order.plan);
  const { data: partner, error } = await db
    .from('promo_partners')
    .insert({
      name: order.company_name,
      logo_url: '',
      link_url: order.website,
      is_visible: false,
      is_featured: false,
      partner_type: 'supplier',
      display_order: 0,
      starts_at: new Date().toISOString(),
    })
    .select('id')
    .single();
  if (error || !partner) throw new Error(`partner listing not created: ${error?.message}`); // Stripe retries
  await db.from('partner_orders').update({ partner_id: partner.id }).eq('id', order.id);
  await db.from('promo_partner_private').upsert(
    { partner_id: partner.id, contact_name: order.contact_name, contact_email: order.contact_email, updated_at: new Date().toISOString() },
    { onConflict: 'partner_id' },
  );

  let loginNote = 'Their dashboard invite was sent.';
  const login = await ensurePartnerLogin({ partnerId: partner.id, email: order.contact_email, name: order.contact_name, partnerName: order.company_name });
  if (login.ok) {
    await sendPartnerSignInEmail(order.contact_email, { invited: true, partnerName: order.company_name }).catch(() => {
      loginNote = 'The dashboard invite email failed. Re-send it from Admin → Partners.';
    });
  } else {
    loginNote = `No dashboard login was created: ${login.error}`;
  }

  await notifyAdmin(
    `💰 New ListWorx partner: ${order.company_name} (${plan ? PARTNER_PLANS[plan].priceLabel : order.plan})`,
    brandedEmail({
      kicker: 'Admin, partners',
      title: 'A new partner paid for the Partner Package',
      body:
        detailRows([
          ['Company', order.company_name],
          ['Contact', `${order.contact_name} (${order.contact_email}${order.phone ? `, ${order.phone}` : ''})`],
          ['Plan', plan ? `${PARTNER_PLANS[plan].label}, ${PARTNER_PLANS[plan].priceLabel}` : order.plan],
          ['Website', order.website || 'not given'],
        ]) +
        `<p>Their listing was created and is <strong>hidden</strong>. ${loginNote} Once their logo and description are in, open Admin → Partners, check it, and switch it to Visible.</p>`,
      ctaLabel: 'Open Partners',
      ctaHref: `${BASE_URL}/admin/crm/partners`,
    }),
  ).catch(() => {});
}

/** The partner's Stripe subscription ended: their placements come down. */
export async function handlePartnerSubscriptionEnded(subscription: any) {
  const db = createSupabaseAdminClient();
  const now = new Date().toISOString();
  const { data: order } = await db
    .from('partner_orders')
    .update({ status: 'canceled', canceled_at: now })
    .eq('stripe_subscription_id', subscription.id)
    .neq('status', 'canceled')
    .select('partner_id, company_name')
    .maybeSingle();
  if (!order) return;
  if (order.partner_id) await db.from('promo_partners').update({ ends_at: now, updated_at: now }).eq('id', order.partner_id);
  await notifyAdmin(
    `Partner subscription ended: ${order.company_name}`,
    brandedEmail({
      kicker: 'Admin, partners',
      title: 'A partner subscription ended',
      body: `<p>${order.company_name}'s Partner Package ended in Stripe, so their logo and listing came down automatically.</p>`,
      ctaLabel: 'Open Partners',
      ctaHref: `${BASE_URL}/admin/crm/partners`,
    }),
  ).catch(() => {});
}
