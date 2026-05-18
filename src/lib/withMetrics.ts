import { type NextRequest, NextResponse } from 'next/server';
import { adminClient } from '@/lib/supabase/admin';

type RouteHandler = (req: NextRequest) => Promise<NextResponse>;

// Wraps a route handler and records route, method, status_code, response_time,
// timestamp, and error_message for every request. Insert is fire-and-forget so
// it never adds latency to the response.
export function withMetrics(route: string, handler: RouteHandler): RouteHandler {
  return async (req: NextRequest): Promise<NextResponse> => {
    const start = Date.now();
    let status = 500;
    let errorMessage: string | null = null;
    let response: NextResponse;

    try {
      response = await handler(req);
      status = response.status;
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : String(err);
      response = NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }

    const metric = {
      route,
      method: req.method,
      status_code: status,
      response_time: Date.now() - start,
      timestamp: new Date().toISOString(),
      error_message: errorMessage,
    };

    console.log('[metrics]', JSON.stringify(metric));

    adminClient.from('request_metrics').insert(metric).then(({ error }) => {
      if (error) console.error('[metrics] insert failed:', error.message);
    });

    return response;
  };
}
