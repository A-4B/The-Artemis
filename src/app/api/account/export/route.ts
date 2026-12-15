import { NextResponse } from 'next/server';
import { errorResponse } from '@/lib/api';
import { exportAccountCsv, exportAccountData } from '@/server/account';
import { authedRead } from '@/server/route';

export const dynamic = 'force-dynamic';

/**
 * GET /api/account/export?format=json|csv
 * "Download my data" (spec §3). JSON is the full, faithful copy; CSV is the
 * same content laid out for a spreadsheet.
 */
export async function GET(request: Request): Promise<Response> {
  try {
    const { user } = await authedRead(request);
    const format = new URL(request.url).searchParams.get('format') ?? 'json';
    const stamp = new Date().toISOString().slice(0, 10);

    if (format === 'csv') {
      const csv = await exportAccountCsv(user.id);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="cyclesense-export-${stamp}.csv"`,
        },
      });
    }

    const data = await exportAccountData(user.id);
    return new NextResponse(JSON.stringify(data, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="cyclesense-export-${stamp}.json"`,
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
