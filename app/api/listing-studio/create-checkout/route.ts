import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { createStripeServerClient } from '@/lib/stripe-server';
import { getStudioPlan, pickStudioLineItem, studioLookupKey } from '@/lib/listing-studio-plans';

export async function POST(request: NextRequest) {
  try {
    // ── Step 1: Auth ──────────────────────────────────────────────────────────
    const supabase = createClient();
    // getUser() verifies the token with Supabase Auth; getSession() trusts the cookie as-is.
    const {
      data: { user: verifiedUser },
    } = await supabase.auth.getUser();
    const session = verifiedUser ? { user: verifiedUser } : null;

    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = session.user;

    // ── Step 2: Role check ────────────────────────────────────────────────────
    const admin = createSupabaseAdminClient();

    const { data: userRecord } = await admin
      .from('users')
      .select('role, name')
      .eq('id', user.id)
      .maybeSingle();

    if (userRecord?.role !== 'REALTOR') {
      return NextResponse.json(
        { error: 'Listing Studio is only available for realtors' },
        { status: 403 }
      );
    }

    // ── Step 3: Which plan. The price comes from the server's plan list. ───────
    const body = await request.json().catch(() => ({}));
    const plan = getStudioPlan(body.plan);
    const interval = body.interval === 'annual' ? 'annual' : 'monthly';
    if (!plan) {
      return NextResponse.json({ error: 'Choose a plan.' }, { status: 400 });
    }

    const stripe = createStripeServerClient();

    const { data: realtorProfile } = await admin
      .from('realtor_profiles')
      .select('stripe_customer_id, stripe_subscription_id, listing_studio_status')
      .eq('user_id', user.id)
      .maybeSingle();

    // One plan at a time, so nobody is billed twice.
    if (realtorProfile?.stripe_subscription_id && realtorProfile.listing_studio_status === 'active') {
      return NextResponse.json(
        { error: 'You already have a Listing Studio plan. Email adeyo@listworx.co and we will switch it for you.' },
        { status: 409 }
      );
    }

    let customerId = realtorProfile?.stripe_customer_id as string | undefined;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: userRecord?.name || user.email || '',
        metadata: {
          user_id: user.id,
          user_type: 'realtor',
        },
      });

      customerId = customer.id;

      await admin
        .from('realtor_profiles')
        .update({ stripe_customer_id: customerId })
        .eq('user_id', user.id);
    }

    // ── Step 6: Create Stripe checkout session ────────────────────────────────
    const baseUrl = process.env.APP_BASE_URL || 'https://listworx.co';

    const savedPrices = await stripe.prices.list({ lookup_keys: [studioLookupKey(plan, interval)], active: true, limit: 1 });

    const checkoutSession = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      customer: customerId,
      line_items: [pickStudioLineItem(plan, interval, savedPrices.data[0])],
      success_url: `${baseUrl}/requestor-dashboard/listing-studio?checkout=success`,
      cancel_url: `${baseUrl}/listing-studio#pricing`,
      metadata: {
        user_id: user.id,
        user_type: 'realtor',
        product: 'listing_studio',
        listing_studio_plan: plan.id,
      },
      subscription_data: {
        metadata: {
          user_id: user.id,
          user_type: 'realtor',
          product: 'listing_studio',
        listing_studio_plan: plan.id,
        },
      },
    });

    // ── Step 7: Return checkout URL ───────────────────────────────────────────
    return NextResponse.json({ url: checkoutSession.url });
  } catch (error: any) {
    console.error('Listing Studio checkout error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}
