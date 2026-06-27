import { getStore } from "@netlify/blobs";

export default async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const { lat, lng, ownerId } = await req.json();

    if (lat === undefined || lng === undefined || !ownerId) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const shareId = Math.random().toString(36).substring(2, 12);
    const timestamp = Date.now();

    const store = getStore("locations");
    await store.set(shareId, JSON.stringify({
      lat,
      lng,
      timestamp,
      ownerId,
      active: true
    }));

    return new Response(JSON.stringify({ shareId }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message || "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
};
