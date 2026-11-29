import type { NextRequest } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase-admin';
import { getRequestUser } from '@/lib/server/require-admin';
import { getVerifiedMembership } from '@/lib/server/membership';
import { checkToolAccess, getTool, type Tool, type ToolAccessResult, type ToolViewer } from '@/lib/toolbox/registry';

export type ToolboxViewer = ToolViewer & { signedIn: boolean; userId: string | null; contractorId: string | null };

/**
 * Who is asking, verified on the server: signed in or not, admin or not, and
 * their current membership from the subscriptions table. Never trust a tier
 * or role sent by the browser.
 */
export async function getToolboxViewer(request: NextRequest): Promise<ToolboxViewer> {
  const user = await getRequestUser(request);
  if (!user) return { signedIn: false, userId: null, contractorId: null, tier: null, isAdmin: false };
  const [membership, { data: profile }] = await Promise.all([
    getVerifiedMembership(user.id),
    createSupabaseAdminClient().from('users').select('role').eq('id', user.id).maybeSingle(),
  ]);
  return {
    signedIn: true,
    userId: user.id,
    contractorId: membership.contractorId,
    tier: membership.tier,
    isAdmin: profile?.role === 'ADMIN',
  };
}

/** Looks up a tool and checks the viewer may open it. */
export async function authorizeTool(
  request: NextRequest,
  slug: string,
): Promise<{ tool: Tool | undefined; viewer: ToolboxViewer; access: ToolAccessResult }> {
  const tool = getTool(slug);
  const viewer = await getToolboxViewer(request);
  return { tool, viewer, access: checkToolAccess(tool, viewer) };
}

/** HTTP status and message for a denied tool. Unpublished tools answer 404 so drafts stay invisible. */
export function deniedResponse(access: Exclude<ToolAccessResult, { ok: true }>) {
  if (access.reason === 'sign_in') return { status: 401, body: { error: 'Sign in to use this tool.', locked: true } };
  if (access.reason === 'upgrade') return { status: 403, body: { error: 'Included with Growth and Business Pro.', locked: true } };
  return { status: 404, body: { error: 'Not found' } };
}
