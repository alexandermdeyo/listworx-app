import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { requireAdminRequest } from '@/lib/server/require-admin';

const VALID_ACTIONS = ['pause', 'activate', 'remove', 'toggle_emails', 'archive', 'unarchive'] as const;

export async function PATCH(request: NextRequest) {
  const adminId = await requireAdminRequest(request);
  if (!adminId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabaseAdmin = createSupabaseAdminClient();

  try {
    const { contractorId, action } = await request.json();

    if (!contractorId || !action) {
      return NextResponse.json({ error: 'contractorId and action are required' }, { status: 400 });
    }

    if (!VALID_ACTIONS.includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    const updatePayload: Record<string, any> = { updated_at: new Date().toISOString() };

    if (action === 'pause') {
      updatePayload.partner_status = 'paused';
    } else if (action === 'activate') {
      updatePayload.partner_status = 'active';
    } else if (action === 'remove') {
      updatePayload.partner_status = 'removed';
      updatePayload.archived = true;
    } else if (action === 'archive') {
      updatePayload.archived = true;
    } else if (action === 'unarchive') {
      updatePayload.archived = false;
    } else if (action === 'toggle_emails') {
      const { data: current } = await supabaseAdmin
        .from('contractor_profiles')
        .select('notification_email')
        .eq('id', contractorId)
        .single();
      updatePayload.notification_email = !(current?.notification_email ?? true);
    }

    const { error } = await supabaseAdmin
      .from('contractor_profiles')
      .update(updatePayload)
      .eq('id', contractorId);

    if (error) throw error;

    await supabaseAdmin.from('audit_logs').insert({
      user_id: adminId,
      action: 'contractor_status_change',
      table_name: 'contractor_profiles',
      record_id: contractorId,
      changes: { admin_id: adminId, action, ...updatePayload },
      created_at: new Date().toISOString(),
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Contractor status update error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
