// Katalog mode AI Image Generator (brief CEO 2026-12-21): 50 subfitur
// dalam satu workspace. Mode "generate"/"edit" memanggil API gambar di
// server; mode "support" adalah kontrol pendukung yang berjalan lokal.
export type ModeKind = "generate" | "edit" | "support";
export interface ImageMode {
  id: string;
  name: string;
  desc: string;
  category: string;
  kind: ModeKind;
  needsImage: boolean;
  instruction: string;
}

const m = (
  id: string,
  name: string,
  desc: string,
  category: string,
  kind: ModeKind,
  needsImage: boolean,
  instruction: string,
): ImageMode => ({ id, name, desc, category, kind, needsImage, instruction });

export const IMAGE_MODES: ImageMode[] = [
  // A. CREATE
  m("text-to-image", "Text to Image", "Membuat gambar dari deskripsi teks atau prompt pengguna.", "Create", "generate", false, ""),
  m("image-to-image", "Image to Image", "Mengubah gambar referensi menjadi gambar baru berdasarkan instruksi pengguna.", "Create", "edit", true, "Transform this reference image into a new image following the instruction, keeping the main subject recognizable."),
  m("sketch-to-image", "Sketch to Image", "Mengubah sketsa atau coretan menjadi gambar ilustrasi yang lebih sempurna.", "Create", "edit", true, "Turn this sketch into a finished, polished illustration following its composition."),
  m("ai-logo-generator", "AI Logo Generator", "Membuat logo perusahaan, gaming, maskot, toko, dan personal branding.", "Create", "generate", false, "Design a clean vector-style logo, centered, simple shapes, plain background:"),
  m("ai-poster-generator", "AI Poster Generator", "Membuat poster film, promosi, acara, dan desain iklan.", "Create", "generate", false, "Design a striking poster with strong composition and space for a title:"),
  // B. TRANSFORM
  m("photo-to-anime", "Photo to Anime", "Mengubah foto menjadi gaya Japanese Anime, Manga, Manhwa, Chibi, dan Webtoon.", "Transform", "edit", true, "Convert this photo into Japanese anime style, keeping the person's identity, pose, and outfit recognizable."),
  m("photo-to-cartoon", "Photo to Cartoon", "Mengubah foto menjadi karakter kartun 2D atau 3D.", "Transform", "edit", true, "Convert this photo into a cartoon character, keeping identity and pose recognizable."),
  m("photo-to-3d", "Photo to 3D", "Mengubah foto menjadi karakter bergaya 3D stylized, toy-like, dan animasi.", "Transform", "edit", true, "Convert this photo into a stylized 3D toy-like animated character render, keeping identity recognizable."),
  m("ai-portrait-generator", "AI Portrait Generator", "Membuat foto potret profesional, formal, studio, fashion, dan sinematik.", "Transform", "edit", true, "Turn this into a professional studio portrait photo with cinematic lighting, keeping the person's identity."),
  m("ai-avatar-generator", "AI Avatar Generator", "Membuat avatar anime, gaming, chibi, kartun, dan 3D.", "Transform", "edit", true, "Turn this into a profile avatar character, head and shoulders, clean background, keeping identity recognizable."),
  m("style-transfer", "Style Transfer", "Mengubah gaya visual gambar tanpa harus membuat gambar dari awal.", "Transform", "edit", true, "Restyle this image in the requested visual style while keeping the composition and subject."),
  // C. EDIT
  m("background-remover", "Background Remover", "Menghapus latar belakang dan menghasilkan gambar transparan PNG.", "Edit", "edit", true, "Remove the background completely, keep only the main subject with clean edges, transparent background."),
  m("background-generator", "Background Generator", "Membuat latar belakang baru berdasarkan prompt atau pilihan gaya.", "Edit", "edit", true, "Replace the background with the described scene, keep the main subject unchanged, match lighting and perspective."),
  m("object-remover", "Object Remover", "Menghapus orang, benda, noda, atau objek yang tidak diinginkan.", "Edit", "edit", true, "Remove the described unwanted object and fill the area naturally with the surrounding scene."),
  m("object-replacement", "Object Replacement", "Mengganti objek tertentu seperti pakaian, furnitur, kendaraan, atau aksesoris.", "Edit", "edit", true, "Replace the described object with the requested new object, keep everything else unchanged."),
  m("ai-inpainting", "AI Inpainting", "Mengedit bagian tertentu dari gambar menggunakan brush atau seleksi area.", "Edit", "edit", true, "Edit only the described area of this image as instructed, keep the rest unchanged."),
  m("ai-outpainting", "AI Outpainting", "Memperluas gambar ke bagian atas, bawah, kiri, dan kanan dengan menghasilkan area gambar baru.", "Edit", "edit", true, "Extend this image beyond its edges, generating matching new scenery on all sides in the same style."),
  m("ai-photo-editor", "AI Photo Editor", "Mengedit gambar menggunakan perintah teks, seperti mengubah warna, suasana, pencahayaan, dan komposisi.", "Edit", "edit", true, "Edit this photo as instructed (colors, mood, lighting, composition), keep the subject recognizable."),
  // D. ENHANCE
  m("image-upscaler", "Image Upscaler", "Meningkatkan resolusi gambar hingga 2x atau 4x sesuai kemampuan model.", "Enhance", "edit", true, "Upscale and sharpen this image, restore fine detail, do not change the content."),
  m("photo-enhancer", "Photo Enhancer", "Memperjelas gambar, meningkatkan ketajaman, warna, dan detail.", "Enhance", "edit", true, "Enhance this photo: sharper detail, better colors and clarity, do not change the content."),
  m("face-enhancer", "Face Enhancer", "Memperbaiki detail wajah yang buram atau kurang jelas.", "Enhance", "edit", true, "Restore and sharpen the face details in this photo, keep the same person and expression."),
  m("image-colorizer", "Image Colorizer", "Mengubah foto hitam putih menjadi gambar berwarna.", "Enhance", "edit", true, "Colorize this black and white photo with natural, realistic colors."),
  m("blur-remover", "Blur Remover", "Mengurangi efek buram dan memperjelas detail gambar.", "Enhance", "edit", true, "Remove blur and deblur this image, restore clear detail, do not change the content."),
  m("noise-remover", "Noise Remover", "Mengurangi bintik-bintik atau gangguan visual pada gambar.", "Enhance", "edit", true, "Remove visual noise and grain from this image, keep detail and content unchanged."),
  m("old-photo-restoration", "Old Photo Restoration", "Memulihkan foto lama yang rusak, pudar, tergores, atau kehilangan detail.", "Enhance", "edit", true, "Restore this old damaged photo: fix scratches, fading and lost detail, keep the original people and scene."),
  // E. CHARACTER
  m("character-consistency", "Character Consistency", "Mempertahankan identitas karakter agar wajah, rambut, pakaian, dan bentuk tubuh tetap konsisten pada banyak gambar.", "Character", "edit", true, "Generate a new scene with exactly the same character identity: same face, hair, outfit, and body shape as the reference."),
  m("pose-generator", "Pose Generator", "Membuat karakter dalam berbagai pose tubuh.", "Character", "edit", true, "Show the same character from the reference in the described body pose, same identity and outfit."),
  m("expression-generator", "Expression Generator", "Membuat berbagai ekspresi wajah seperti senang, sedih, marah, takut, dan terkejut.", "Character", "edit", true, "Show the same character from the reference with the described facial expression, same identity and outfit."),
  m("character-sheet-generator", "Character Sheet Generator", "Membuat lembar referensi karakter dengan tampak depan, samping, belakang, pose, dan ekspresi.", "Character", "edit", true, "Create a character reference sheet of this character: front, side and back views, several poses and expressions, plain background."),
  m("outfit-changer", "Outfit Changer", "Mengganti pakaian dan kostum karakter tanpa harus membuat ulang karakter.", "Character", "edit", true, "Change the character's outfit to the described clothing, keep face, hair, pose and background unchanged."),
  m("image-variations", "Image Variations", "Membuat beberapa variasi gambar dari satu gambar referensi atau prompt.", "Character", "edit", true, "Create a variation of this image with a fresh composition while keeping the subject and style."),
  // F. DESIGN
  m("youtube-thumbnail-generator", "YouTube Thumbnail Generator", "Membuat thumbnail YouTube dengan komposisi visual menarik.", "Design", "generate", false, "Design a bold YouTube thumbnail, large expressive subject, high contrast, clear focal point:"),
  m("social-media-design", "Social Media Design", "Membuat desain konten Instagram, Facebook, dan TikTok.", "Design", "generate", false, "Design eye-catching social media content artwork:"),
  m("banner-generator", "Banner Generator", "Membuat banner promosi, banner website, dan banner produk.", "Design", "generate", false, "Design a wide promotional banner with space for headline text:"),
  m("wallpaper-generator", "Wallpaper Generator", "Membuat wallpaper smartphone, komputer, dan tablet.", "Design", "generate", false, "Create a beautiful wallpaper artwork, no text:"),
  m("product-photography-generator", "Product Photography Generator", "Membuat foto produk dengan tampilan studio, pencahayaan profesional, dan latar belakang menarik.", "Design", "edit", true, "Turn this into professional studio product photography with attractive background and lighting, keep the product unchanged."),
  m("advertising-design-generator", "Advertising Design Generator", "Membuat materi visual untuk kebutuhan iklan dan promosi bisnis.", "Design", "generate", false, "Design professional advertising visual material for a business promotion:"),
  // G. PENDUKUNG EDITOR (kontrol lokal di workspace)
  m("prompt-enhancer", "Prompt Enhancer", "Mengembangkan prompt sederhana menjadi instruksi gambar yang lebih detail.", "Pendukung", "support", false, ""),
  m("negative-prompt", "Negative Prompt", "Menentukan elemen yang harus dihindari dalam hasil gambar.", "Pendukung", "support", false, ""),
  m("aspect-ratio", "Aspect Ratio", "Mengatur ukuran dan perbandingan gambar, seperti 1:1, 3:4, 9:16, dan 16:9.", "Pendukung", "support", false, ""),
  m("style-preset", "Style Preset", "Memilih gaya gambar yang sudah disediakan.", "Pendukung", "support", false, ""),
  m("image-count", "Image Count", "Mengatur jumlah gambar yang ingin dihasilkan.", "Pendukung", "support", false, ""),
  m("seed-control", "Seed Control", "Menggunakan seed untuk membantu menghasilkan ulang gambar dengan konfigurasi yang sama jika didukung model.", "Pendukung", "support", false, ""),
  m("before-after-comparison", "Before & After Comparison", "Membandingkan gambar sebelum dan sesudah diedit.", "Pendukung", "support", false, ""),
  m("generation-history", "Generation History", "Melihat riwayat gambar yang pernah dibuat.", "Pendukung", "support", false, ""),
  m("favorite-gallery", "Favorite Gallery", "Menyimpan gambar favorit pengguna.", "Pendukung", "support", false, ""),
  m("regenerate-image", "Regenerate Image", "Membuat ulang gambar berdasarkan prompt dan pengaturan sebelumnya.", "Pendukung", "support", false, ""),
  m("download-manager", "Download Manager", "Mengunduh gambar dalam format dan resolusi yang didukung.", "Pendukung", "support", false, ""),
  m("copy-prompt", "Copy Prompt", "Menyalin prompt dari gambar yang pernah dibuat.", "Pendukung", "support", false, ""),
  m("upload-image", "Upload Image", "Mengunggah gambar dari perangkat untuk diedit atau dijadikan referensi.", "Pendukung", "support", false, ""),
];

export const CATEGORIES = ["Create", "Transform", "Edit", "Enhance", "Character", "Design", "Pendukung"];

export const STYLE_PRESETS = [
  "Tanpa preset", "Anime", "Manhwa/Webtoon", "Chibi", "Kartun 2D", "3D Stylized",
  "Fotorealistik", "Sinematik", "Pixel Art", "Cat Air", "Cyberpunk", "Fantasi",
];

export const ASPECT_RATIOS = ["1:1", "3:4", "4:3", "9:16", "16:9"] as const;
export type AspectRatio = (typeof ASPECT_RATIOS)[number];

// Ukuran yang didukung model gambar OpenAI (gpt-image-1).
export function sizeForRatio(ratio: string): string {
  if (ratio === "3:4" || ratio === "9:16") return "1024x1536";
  if (ratio === "4:3" || ratio === "16:9") return "1536x1024";
  return "1024x1024";
}

export function findMode(id: unknown): ImageMode | null {
  return IMAGE_MODES.find((mode) => mode.id === id) ?? null;
}

// Prompt Enhancer lokal berbasis template (bukan AI): menambah detail
// komposisi/cahaya/kualitas secara jujur dan bisa diedit pengguna.
export function enhancePromptLocal(prompt: string, style: string): string {
  const base = prompt.trim();
  if (!base) return "";
  const parts = [base];
  if (style && style !== "Tanpa preset") parts.push(`gaya ${style.toLowerCase()}`);
  parts.push("komposisi jelas, subjek utama menonjol, pencahayaan bagus, detail tajam, kualitas tinggi");
  return parts.join(", ");
}

export function buildPrompt(
  mode: ImageMode,
  prompt: string,
  style: string,
  negative: string,
): string {
  const parts: string[] = [];
  if (mode.instruction) parts.push(mode.instruction);
  if (prompt.trim()) parts.push(prompt.trim());
  if (style && style !== "Tanpa preset") parts.push(`Style: ${style}.`);
  if (negative.trim()) parts.push(`Avoid: ${negative.trim()}.`);
  return parts.join(" ");
}

export interface GenerateInput {
  modeId: unknown;
  prompt: unknown;
  negative: unknown;
  style: unknown;
  ratio: unknown;
  count: unknown;
  seed: unknown;
  hasImage: boolean;
}

export function validateGenerate(input: GenerateInput): { error: string } | { mode: ImageMode; prompt: string; count: number; size: string } {
  const mode = findMode(input.modeId);
  if (!mode) return { error: "Mode tidak dikenal." };
  if (mode.kind === "support") return { error: "Mode pendukung adalah kontrol workspace, pilih mode Create/Transform/Edit/Enhance/Character/Design untuk membuat gambar." };
  const prompt = typeof input.prompt === "string" ? input.prompt.trim().slice(0, 2000) : "";
  if (mode.kind === "generate" && !prompt) return { error: "Isi prompt/deskripsi gambar dulu." };
  if (mode.needsImage && !input.hasImage) return { error: "Mode ini butuh gambar referensi: unggah gambar dulu." };
  const countRaw = Number(input.count);
  const count = Number.isFinite(countRaw) ? Math.min(4, Math.max(1, Math.floor(countRaw))) : 1;
  const ratio = typeof input.ratio === "string" ? input.ratio : "1:1";
  const style = typeof input.style === "string" ? input.style.slice(0, 60) : "";
  const negative = typeof input.negative === "string" ? input.negative.slice(0, 500) : "";
  return { mode, prompt: buildPrompt(mode, prompt, style, negative), count, size: sizeForRatio(ratio) };
}

export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

// Validasi data URL gambar unggahan di server (tipe + ukuran hasil decode).
export function parseImageDataUrl(value: unknown): { bytes: Buffer; type: string } | { error: string } {
  if (typeof value !== "string" || !value) return { error: "Gambar referensi kosong." };
  const match = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(value);
  if (!match) return { error: "Format gambar harus PNG, JPG, atau WebP." };
  const bytes = Buffer.from(match[2], "base64");
  if (bytes.length === 0) return { error: "Gambar referensi kosong." };
  if (bytes.length > MAX_IMAGE_BYTES) return { error: "Gambar maksimal 3 MB." };
  return { bytes, type: match[1] };
}
