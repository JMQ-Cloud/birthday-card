// POST /api/upload  —— 接收制作入口上传的照片，写入 EdgeOne Pages Blob 存储
// 返回 { id, url }，其中 url 可直接放进贺卡链接里当作 <img src>
import { getStore } from "@edgeone/pages-blob";

const MAX_BYTES = 5 * 1024 * 1024; // 单张不超过 5MB（前端已压缩到约 560×560）
const ALLOWED = ["image/jpeg", "image/png", "image/webp"];

export async function onRequestPost(context) {
  try {
    const request = context.request;
    const ct = (request.headers.get("content-type") || "").toLowerCase();
    if (ct.indexOf("multipart/form-data") === -1) {
      return json({ error: "bad request" }, 400);
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!file || typeof file === "string") {
      return json({ error: "no file" }, 400);
    }
    if (file.size > MAX_BYTES) {
      return json({ error: "file too large" }, 413);
    }
    const type = file.type || "image/jpeg";
    if (ALLOWED.indexOf(type) === -1) {
      return json({ error: "unsupported type" }, 415);
    }

    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const bytes = new Uint8Array(await file.arrayBuffer());

    const store = getStore({ name: "card-photos", consistency: "strong" });
    await store.set("photos/" + id, bytes);
    await store.setJSON("meta/" + id, { type: type, size: bytes.length, t: Date.now() });

    return json({ id: id, url: "/api/photo/" + id });
  } catch (err) {
    return json({ error: String((err && err.message) || err) }, 500);
  }
}

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
