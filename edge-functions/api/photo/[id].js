// GET /api/photo/:id  —— 从 EdgeOne Pages Blob 存储读取照片并返回给贺卡页面
import { getStore } from "@edgeone/pages-blob";

export async function onRequestGet(context) {
  try {
    const params = context.params || {};
    const id = String(params.id || "");
    if (!/^[a-z0-9]{6,24}$/.test(id)) {
      return new Response("Not found", { status: 404 });
    }

    const store = getStore({ name: "card-photos", consistency: "strong" });
    const meta = await store.get("meta/" + id, { type: "json" });
    if (!meta) {
      return new Response("Not found", { status: 404 });
    }
    const buf = await store.get("photos/" + id, { type: "arrayBuffer" });
    if (!buf) {
      return new Response("Not found", { status: 404 });
    }

    return new Response(buf, {
      status: 200,
      headers: {
        "Content-Type": meta.type || "image/jpeg",
        "Cache-Control": "public, max-age=31536000, immutable"
      }
    });
  } catch (err) {
    return new Response("Server error", { status: 500 });
  }
}
