interface Env {
  // Replace with Supabase service client configured only on the server.
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
}

type TrackingBody = {
  orderId: string;
  carrier: string;
  trackingNumber: string;
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  // TODO production:
  // 1. Verify seller session/JWT server-side.
  // 2. Load order and verify the authenticated seller owns the order's shop.
  // 3. Validate carrier/tracking number and allowed order state.
  // 4. Persist tracking event and append audit log transactionally.
  // 5. Notify customer.
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  let body: TrackingBody;
  try {
    body = await request.json() as TrackingBody;
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.orderId || !body.carrier || !body.trackingNumber) {
    return Response.json({ error: "orderId, carrier and trackingNumber are required" }, { status: 400 });
  }

  return Response.json({
    accepted: false,
    message: "Starter endpoint only. Add authenticated Supabase persistence before use.",
    received: body
  }, { status: 501 });
};
