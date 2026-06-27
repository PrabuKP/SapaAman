import { getStore } from "@netlify/blobs";

export default async (req: Request) => {
  try {
    const url = new URL(req.url);
    const ownerId = url.searchParams.get("ownerId");

    if (!ownerId) {
      return new Response(JSON.stringify({ error: "Missing ownerId" }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const store = getStore("contacts");

    if (req.method === "GET") {
      const contactsStr = await store.get(ownerId, { type: "text" });
      const contacts = contactsStr ? JSON.parse(contactsStr) : [];
      return new Response(JSON.stringify({ contacts }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }

    if (req.method === "POST") {
      const { contacts } = await req.json();

      if (!Array.isArray(contacts)) {
        return new Response(JSON.stringify({ error: "Contacts must be an array" }), {
          status: 400,
          headers: { "Content-Type": "application/json" }
        });
      }

      await store.set(ownerId, JSON.stringify(contacts));
      return new Response(JSON.stringify({ success: true, contacts }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }

    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { "Content-Type": "application/json" }
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message || "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
};
