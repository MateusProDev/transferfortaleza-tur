import { NextRequest, NextResponse } from 'next/server';
import { getAdminFirestore } from '@/lib/firebase-admin';
import { requireAdminSession } from '@/lib/admin-api-auth';
import { syncMissingLeads } from '@/lib/sheets/sync';
import { LEADS_ENABLED, leadsDisabledResponse } from '@/lib/leads-feature';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  if (!LEADS_ENABLED) return leadsDisabledResponse();

  try {
    const authResult = await requireAdminSession(request);
    if (authResult instanceof NextResponse) return authResult;

    const db = getAdminFirestore();
    if (!db) {
      return Response.json({ error: 'Firestore indisponível' }, { status: 500 });
    }

    const snapshot = await db.collection('leads_tracking').get();
    const leads = snapshot.docs.map((doc: any) => doc.data());
    const result = await syncMissingLeads(leads);

    return Response.json({ ok: true, ...result });
  } catch (error) {
    console.error('[api/admin/sync-sheets] error:', error);
    return Response.json({ error: 'Erro ao sincronizar planilha' }, { status: 500 });
  }
}
