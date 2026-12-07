export async function uploadFile(file: File) {
  const upload = new FormData();
  upload.append("file", file);
  upload.append("upload_preset", import.meta.env.PUBLIC_CLOUDINARY_UPLOAD_PRESET);
  // O envio direto evita o limite de tamanho das funções da Vercel e permite vídeos.
  const resourceType = file.type.startsWith("video/") ? "video" : "image";
  const response = await fetch(`https://api.cloudinary.com/v1_1/${import.meta.env.PUBLIC_CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`, { method: "POST", body: upload });
  const uploaded = await response.json().catch(() => null);
  if (!response.ok) throw new Error(uploaded?.error?.message || `Não foi possível enviar “${file.name}”.`);
  if (!uploaded.secure_url) throw new Error(`O envio de “${file.name}” não foi concluído.`);
  return String(uploaded.secure_url);
}
