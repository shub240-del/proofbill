import 'server-only';
import { userClient } from '../supabase/server';

export async function ownerWorkspace() {
  const client = await userClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return null;
  const { data: workspace, error } = await client.rpc('proofbill_get_or_create_workspace');
  if (error || typeof workspace !== 'string') throw new Error('Workspace provisioning failed');
  const result = await client.from('proofbill_platform_billing')
    .select('stripe_customer_id, status').eq('workspace_id', workspace).single();
  if (result.error) throw new Error('Workspace billing lookup failed');
  return { workspace, user, billing: result.data };
}
