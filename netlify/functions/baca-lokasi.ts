import { getStore } from "@netlify/blobs";

export default async (req: Request) => {
  if (req.method !== "GET" && req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const url = new URL(req.url);
    let shareId = url.searchParams.get("id") || url.searchParams.get("shareId");

    if (!shareId && req.method === "POST") {
      const body = await req.json().catch(() => ({}));
      shareId = body.shareId;
    }

    if (!shareId) {
      return new Response(JSON.stringify({ error: "Missing shareId parameter" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const store = getStore("locations");
    const existingDataStr = await store.get(shareId, { type: "text" });
    if (!existingDataStr) {
      return new Response(JSON.stringify({ error: "Lokasi tidak ditemukan atau sesi telah berakhir" }), {
        status: 404,
        headers: { "Content-Type": "application/json" }
      });
    }

    const data = JSON.parse(existingDataStr);
    return new Response(JSON.stringify(data), {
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
