import { getStore } from "@netlify/blobs";

export default async (req: Request) => {
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const { shareId, lat, lng, active } = await req.json();

    if (!shareId) {
      return new Response(JSON.stringify({ error: "Missing shareId" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const store = getStore("locations");
    const existingDataStr = await store.get(shareId, { type: "text" });
    if (!existingDataStr) {
      return new Response(JSON.stringify({ error: "Location session not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" }
      });
    }

    const existingData = JSON.parse(existingDataStr);

    const updatedData = {
      ...existingData,
      lat: lat !== undefined ? lat : existingData.lat,
      lng: lng !== undefined ? lng : existingData.lng,
      active: active !== undefined ? active : existingData.active,
      timestamp: Date.now()
    };

    await store.set(shareId, JSON.stringify(updatedData));

    return new Response(JSON.stringify({ success: true, active: updatedData.active }), {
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
