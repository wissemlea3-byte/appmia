import * as THREE from 'three';
import { HOTSPOTS, HotspotItem } from '../data/scienceBookData';

const PAGE_W_PX = 1536;
const PAGE_H_PX = 2048;

export interface BookTextureSet {
  pages: Record<1 | 2 | 3 | 4 | 5, THREE.CanvasTexture>;
  backCover: THREE.CanvasTexture;
  spine: THREE.CanvasTexture;
  paperEdges: THREE.CanvasTexture;
  deskSurface: THREE.CanvasTexture;
  dispose: () => void;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function loadImageOptional(src: string): Promise<HTMLImageElement | null> {
  return loadImage(src).catch(() => null);
}

function drawPaperBase(ctx: CanvasRenderingContext2D, w: number, h: number, spineSide: 'left' | 'right') {
  ctx.fillStyle = '#faf6ee';
  ctx.fillRect(0, 0, w, h);

  // Subtle organic paper grain
  ctx.fillStyle = 'rgba(160, 140, 110, 0.035)';
  for (let i = 0; i < 1800; i++) {
    const px = ((i * 7919) % 1000) * 0.001 * w;
    const py = ((i * 6271) % 1000) * 0.001 * h;
    ctx.fillRect(px, py, 2, 2);
  }

  // Soft outer edge vignette
  const outerGrad =
    spineSide === 'left'
      ? ctx.createLinearGradient(w - 50, 0, w, 0)
      : ctx.createLinearGradient(50, 0, 0, 0);
  outerGrad.addColorStop(0, 'rgba(120, 100, 70, 0)');
  outerGrad.addColorStop(1, 'rgba(100, 80, 50, 0.14)');
  ctx.fillStyle = outerGrad;
  ctx.fillRect(spineSide === 'left' ? w - 50 : 0, 0, 50, h);

  // Spine gutter shadow
  const gutterW = 90;
  const spineGrad =
    spineSide === 'left'
      ? ctx.createLinearGradient(0, 0, gutterW, 0)
      : ctx.createLinearGradient(w, 0, w - gutterW, 0);
  spineGrad.addColorStop(0, 'rgba(25, 20, 15, 0.28)');
  spineGrad.addColorStop(0.35, 'rgba(40, 32, 22, 0.10)');
  spineGrad.addColorStop(1, 'rgba(40, 32, 22, 0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(spineSide === 'left' ? 0 : w - gutterW, 0, gutterW, h);
}

function drawPageNumberFooter(ctx: CanvasRenderingContext2D, pageNum: string, label: string, w: number, h: number) {
  ctx.save();
  ctx.strokeStyle = 'rgba(15, 118, 110, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(76, h - 76);
  ctx.lineTo(w - 76, h - 76);
  ctx.stroke();

  ctx.fillStyle = '#475569';
  ctx.font = '600 24px "Tajawal", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(label, w - 84, h - 38);

  ctx.fillStyle = '#0f766e';
  ctx.font = '700 30px "Cairo", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`صفحة ${pageNum}`, 84, h - 36);
  ctx.restore();
}

function drawHotspotFrame(ctx: CanvasRenderingContext2D, hs: HotspotItem, w: number, h: number) {
  const rx = hs.rect.x * w;
  const ry = hs.rect.y * h;
  const rw = hs.rect.w * w;
  const rh = hs.rect.h * h;

  ctx.save();
  ctx.strokeStyle = hs.accentColor;
  ctx.globalAlpha = 0.52;
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.roundRect(rx, ry, rw, rh, 14);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.globalAlpha = 0.92;
  ctx.lineWidth = 6;
  const cLen = Math.min(26, rw * 0.18, rh * 0.18);

  ctx.beginPath();
  ctx.moveTo(rx, ry + cLen);
  ctx.lineTo(rx, ry);
  ctx.lineTo(rx + cLen, ry);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(rx + rw - cLen, ry);
  ctx.lineTo(rx + rw, ry);
  ctx.lineTo(rx + rw, ry + cLen);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(rx, ry + rh - cLen);
  ctx.lineTo(rx, ry + rh);
  ctx.lineTo(rx + cLen, ry + rh);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(rx + rw - cLen, ry + rh);
  ctx.lineTo(rx + rw, ry + rh);
  ctx.lineTo(rx + rw, ry + rh - cLen);
  ctx.stroke();

  const badgeR = 20;
  const bx = rx + rw - 18;
  const by = ry + 18;
  ctx.fillStyle = hs.accentColor;
  ctx.beginPath();
  ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 20px "Cairo", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(hs.index), bx, by + 1);
  ctx.restore();
}

function drawImageClippedRounded(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.clip();
  // Cover-fit crop
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;
  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) * 0.5;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) * 0.5;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);

  // Subtle bottom gradient scrim for Arabic caption legibility
  const scrim = ctx.createLinearGradient(0, y + h * 0.58, 0, y + h);
  scrim.addColorStop(0, 'rgba(6, 20, 26, 0)');
  scrim.addColorStop(1, 'rgba(6, 20, 26, 0.88)');
  ctx.fillStyle = scrim;
  ctx.fillRect(x, y + h * 0.55, w, h * 0.45);
  ctx.restore();
}

function drawCoverPage(
  w: number,
  h: number,
  anatomyImg: HTMLImageElement | null,
  atpImg: HTMLImageElement | null,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0a252c');
  bg.addColorStop(0.5, '#0e343c');
  bg.addColorStop(1, '#06181e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle linen weave
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Spine fold groove on right side (RTL Arabic book cover)
  const groove = ctx.createLinearGradient(w - 75, 0, w, 0);
  groove.addColorStop(0, 'rgba(0,0,0,0)');
  groove.addColorStop(0.35, 'rgba(0,0,0,0.42)');
  groove.addColorStop(0.55, 'rgba(255,255,255,0.08)');
  groove.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = groove;
  ctx.fillRect(w - 75, 0, 75, h);

  // Gold foil double border
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 5;
  ctx.strokeRect(64, 64, w - 160, h - 128);
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(82, 82, w - 196, h - 164);

  ctx.fillStyle = '#d4af37';
  ctx.font = '600 32px "Cairo", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('السلسلة العلمية التفاعلية ثلاثية الأبعاد', w * 0.48, 170);

  ctx.fillStyle = '#fef3c7';
  ctx.font = '800 86px "Cairo", sans-serif';
  ctx.fillText('أطلس جسم الإنسان', w * 0.48, 282);

  ctx.fillStyle = '#5eead4';
  ctx.font = '700 44px "Cairo", sans-serif';
  ctx.fillText('الهضم وأهميته  ·  دور الدّم والتنفّس', w * 0.48, 362);

  const divGrad = ctx.createLinearGradient(w * 0.16, 412, w * 0.80, 412);
  divGrad.addColorStop(0, 'rgba(212,175,55,0)');
  divGrad.addColorStop(0.5, 'rgba(212,175,55,0.9)');
  divGrad.addColorStop(1, 'rgba(212,175,55,0)');
  ctx.strokeStyle = divGrad;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.16, 412);
  ctx.lineTo(w * 0.80, 412);
  ctx.stroke();

  // Hotspot 1 Medallion Card with photorealistic anatomy render
  const h1 = HOTSPOTS[0];
  const m1x = h1.rect.x * w;
  const m1y = h1.rect.y * h;
  const m1w = h1.rect.w * w;
  const m1h = h1.rect.h * h;

  if (anatomyImg) {
    drawImageClippedRounded(ctx, anatomyImg, m1x, m1y, m1w, m1h, 24);
  } else {
    ctx.fillStyle = 'rgba(7, 26, 32, 0.85)';
    ctx.beginPath();
    ctx.roundRect(m1x, m1y, m1w, m1h, 24);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(212, 175, 55, 0.78)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(m1x, m1y, m1w, m1h, 24);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 34px "Cairo", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('التكامل الحيوي: الهضم والدوران والتنفّس', m1x + m1w * 0.5, m1y + m1h - 32);

  // Hotspot 2 Medallion Card with photorealistic cellular ATP render
  const h2 = HOTSPOTS[1];
  const m2x = h2.rect.x * w;
  const m2y = h2.rect.y * h;
  const m2w = h2.rect.w * w;
  const m2h = h2.rect.h * h;

  if (atpImg) {
    drawImageClippedRounded(ctx, atpImg, m2x, m2y, m2w, m2h, 20);
  } else {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(m2x, m2y, m2w, m2h, 20);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(234, 179, 8, 0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(m2x, m2y, m2w, m2h, 20);
  ctx.stroke();

  ctx.fillStyle = '#fde68a';
  ctx.font = '700 28px "Cairo", sans-serif';
  ctx.fillText('توليد الطاقة الخلوية: C6H12O6 + 6O2 ⟶ 6CO2 + 6H2O + ATP', m2x + m2w * 0.5, m2y + m2h - 26);

  drawHotspotFrame(ctx, h1, w, h);
  drawHotspotFrame(ctx, h2, w, h);

  ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
  ctx.font = '600 28px "Tajawal", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('اضغط على الرسوم للمعاينة ثلاثية الأبعاد · أو افتح الغلاف نحو اليمين', w * 0.48, h - 125);

  return canvas;
}

function drawBackCoverTexture(w: number, h: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#071b21');
  bg.addColorStop(1, '#0b2930');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(72, 72, w - 144, h - 144);

  ctx.fillStyle = '#d4af37';
  ctx.font = '700 42px "Cairo", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('نهاية الكتاب التفاعلي', w / 2, h / 2 - 20);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 28px "Tajawal", sans-serif';
  ctx.fillText('منهج العلوم الطبيعية — الجهاز الهضمي والدوراني والتنفسي', w / 2, h / 2 + 40);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawSpineTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#071c22');
  grad.addColorStop(0.5, '#124049');
  grad.addColorStop(1, '#071c22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 1024);

  ctx.fillStyle = '#d4af37';
  [120, 140, 880, 900].forEach((y) => {
    ctx.fillRect(16, y, 224, 6);
  });

  ctx.save();
  ctx.translate(128, 512);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 42px "Cairo", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('أطلس جسم الإنسان · العلوم', 0, 0);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawPaperEdgesTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#efe8d8';
  ctx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 3) {
    const shade = 215 + ((y * 37) % 30);
    ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 22})`;
    ctx.fillRect(0, y, 512, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function drawDeskSurfaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(512, 512, 80, 512, 512, 720);
  grad.addColorStop(0, '#222b38');
  grad.addColorStop(0.6, '#151c26');
  grad.addColorStop(1, '#0b0f16');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
  ctx.lineWidth = 1;
  const step = 64;
  for (let i = 0; i <= 1024; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 1024);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(1024, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export async function createBookTextures(maxAnisotropy: number): Promise<BookTextureSet> {
  const [digImg, bloodImg, coverAnatomyImg, coverAtpImg] = await Promise.all([
    loadImage('/assets/rendered/pdf_digestion.png'),
    loadImage('/assets/rendered/pdf_blood.png'),
    loadImageOptional('/src/assets/images/cover_anatomy_atlas_1795813334943.jpg'),
    loadImageOptional('/src/assets/images/cover_cellular_atp_1795813335369.jpg'),
  ]);

  const makeTex = (canvas: HTMLCanvasElement) => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAnisotropy;
    t.needsUpdate = true;
    return t;
  };

  // Page 1: Cover
  const p1Canvas = drawCoverPage(PAGE_W_PX, PAGE_H_PX, coverAnatomyImg, coverAtpImg);

  // Page 2: Top half of pdf_digestion
  const p2Canvas = document.createElement('canvas');
  p2Canvas.width = PAGE_W_PX;
  p2Canvas.height = PAGE_H_PX;
  const p2Ctx = p2Canvas.getContext('2d')!;
  drawPaperBase(p2Ctx, PAGE_W_PX, PAGE_H_PX, 'left');
  p2Ctx.drawImage(
    digImg,
    0,
    0,
    digImg.width,
    digImg.height * 0.533,
    PAGE_W_PX * 0.045,
    PAGE_H_PX * 0.03,
    PAGE_W_PX * 0.91,
    PAGE_H_PX * 0.905,
  );
  drawPageNumberFooter(p2Ctx, '2', 'الوحدة 1 · الهضم وأهميته', PAGE_W_PX, PAGE_H_PX);
  HOTSPOTS.filter((h) => h.page === 2).forEach((h) => drawHotspotFrame(p2Ctx, h, PAGE_W_PX, PAGE_H_PX));

  // Page 3: Bottom half of pdf_digestion
  const p3Canvas = document.createElement('canvas');
  p3Canvas.width = PAGE_W_PX;
  p3Canvas.height = PAGE_H_PX;
  const p3Ctx = p3Canvas.getContext('2d')!;
  drawPaperBase(p3Ctx, PAGE_W_PX, PAGE_H_PX, 'right');
  p3Ctx.drawImage(
    digImg,
    0,
    digImg.height * 0.533,
    digImg.width,
    digImg.height * 0.467,
    PAGE_W_PX * 0.045,
    PAGE_H_PX * 0.035,
    PAGE_W_PX * 0.91,
    PAGE_H_PX * 0.90,
  );
  drawPageNumberFooter(p3Ctx, '3', 'للاستئناس · مراحل الهضم 1–4', PAGE_W_PX, PAGE_H_PX);
  HOTSPOTS.filter((h) => h.page === 3).forEach((h) => drawHotspotFrame(p3Ctx, h, PAGE_W_PX, PAGE_H_PX));

  // Page 4: Top & middle of pdf_blood
  const p4Canvas = document.createElement('canvas');
  p4Canvas.width = PAGE_W_PX;
  p4Canvas.height = PAGE_H_PX;
  const p4Ctx = p4Canvas.getContext('2d')!;
  drawPaperBase(p4Ctx, PAGE_W_PX, PAGE_H_PX, 'left');
  p4Ctx.drawImage(
    bloodImg,
    0,
    0,
    bloodImg.width,
    bloodImg.height * 0.67,
    PAGE_W_PX * 0.045,
    PAGE_H_PX * 0.03,
    PAGE_W_PX * 0.91,
    PAGE_H_PX * 0.905,
  );
  drawPageNumberFooter(p4Ctx, '4', 'الوحدة 2 · دور الدّم في الجسم', PAGE_W_PX, PAGE_H_PX);
  HOTSPOTS.filter((h) => h.page === 4).forEach((h) => drawHotspotFrame(p4Ctx, h, PAGE_W_PX, PAGE_H_PX));

  // Page 5: Bottom two detailed infographics of pdf_blood stacked cleanly
  const p5Canvas = document.createElement('canvas');
  p5Canvas.width = PAGE_W_PX;
  p5Canvas.height = PAGE_H_PX;
  const p5Ctx = p5Canvas.getContext('2d')!;
  drawPaperBase(p5Ctx, PAGE_W_PX, PAGE_H_PX, 'right');

  p5Ctx.drawImage(
    bloodImg,
    bloodImg.width * 0.503,
    bloodImg.height * 0.672,
    bloodImg.width * 0.482,
    bloodImg.height * 0.258,
    PAGE_W_PX * 0.055,
    PAGE_H_PX * 0.06,
    PAGE_W_PX * 0.89,
    PAGE_H_PX * 0.415,
  );

  p5Ctx.drawImage(
    bloodImg,
    bloodImg.width * 0.015,
    bloodImg.height * 0.672,
    bloodImg.width * 0.482,
    bloodImg.height * 0.258,
    PAGE_W_PX * 0.055,
    PAGE_H_PX * 0.51,
    PAGE_W_PX * 0.89,
    PAGE_H_PX * 0.415,
  );

  drawPageNumberFooter(p5Ctx, '5', 'علاقة الدّم بالتنفّس والهضم', PAGE_W_PX, PAGE_H_PX);
  HOTSPOTS.filter((h) => h.page === 5).forEach((h) => drawHotspotFrame(p5Ctx, h, PAGE_W_PX, PAGE_H_PX));

  const pages = {
    1: makeTex(p1Canvas),
    2: makeTex(p2Canvas),
    3: makeTex(p3Canvas),
    4: makeTex(p4Canvas),
    5: makeTex(p5Canvas),
  };

  const backCover = drawBackCoverTexture(PAGE_W_PX, PAGE_H_PX);
  const spine = drawSpineTexture();
  const paperEdges = drawPaperEdgesTexture();
  const deskSurface = drawDeskSurfaceTexture();

  return {
    pages,
    backCover,
    spine,
    paperEdges,
    deskSurface,
    dispose: () => {
      Object.values(pages).forEach((t) => t.dispose());
      backCover.dispose();
      spine.dispose();
      paperEdges.dispose();
      deskSurface.dispose();
    },
  };
}
