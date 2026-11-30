import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';

async function logAudit(
  supabaseAdmin: ReturnType<typeof createSupabaseAdminClient>,
  adminId: string,
  contractorId: string,
  action: string,
  changes: Record<string, any>
) {
  await supabaseAdmin.from('audit_logs').insert({
    user_id: adminId,
    action,
    table_name: 'contractor_profiles',
    record_id: contractorId,
    changes: { admin_id: adminId, ...changes },
    created_at: new Date().toISOString(),
  });
}

export async function POST(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabaseAdmin = createSupabaseAdminClient();

  try {
    const { contractorId, purchase_type, item_name, quantity, price, status, notes } = await request.json();
    if (!contractorId || !purchase_type || !item_name) {
      return NextResponse.json({ error: 'contractorId, purchase_type and item_name are required' }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from('contractor_purchases')
      .insert({
        contractor_id: contractorId,
        purchase_type,
        item_name,
        quantity: quantity ?? 1,
        price: price ?? 0,
        status: status ?? 'pending',
        notes: notes ?? null,
      })
      .select()
      .single();
    if (error) throw error;

    await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_purchase_add', { purchaseId: data.id, item_name, purchase_type });

    return NextResponse.json({ purchase: data });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabaseAdmin = createSupabaseAdminClient();

  try {
    const { purchaseId, contractorId, ...rest } = await request.json();
    if (!purchaseId || !contractorId) {
      return NextResponse.json({ error: 'purchaseId and contractorId are required' }, { status: 400 });
    }

    const allowed = ['purchase_type', 'item_name', 'quantity', 'price', 'status', 'notes'];
    const updatePayload: Record<string, any> = {};
    for (const field of allowed) {
      if (field in rest) updatePayload[field] = rest[field];
    }

    const { error } = await supabaseAdmin.from('contractor_purchases').update(updatePayload).eq('id', purchaseId).eq('contractor_id', contractorId);
    if (error) throw error;

    await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_purchase_edit', { purchaseId, fields: Object.keys(updatePayload) });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const supabaseAdmin = createSupabaseAdminClient();

  try {
    const { searchParams } = new URL(request.url);
    const purchaseId = searchParams.get('purchaseId');
    const contractorId = searchParams.get('contractorId');
    if (!purchaseId || !contractorId) {
      return NextResponse.json({ error: 'purchaseId and contractorId are required' }, { status: 400 });
    }

    const { error } = await supabaseAdmin.from('contractor_purchases').delete().eq('id', purchaseId).eq('contractor_id', contractorId);
    if (error) throw error;

    await logAudit(supabaseAdmin, adminId, contractorId, 'contractor_purchase_delete', { purchaseId });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
