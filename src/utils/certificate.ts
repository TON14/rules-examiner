import type { GameSystem, VerdictTier } from '../types/quiz';
import { FULL_EXAM_LABEL, type QuizEvaluation } from './quizLogic';

export interface PermitParams {
  system: GameSystem;
  evaluation: QuizEvaluation;
  playerName?: string;
  tableName?: string;
  examLabel?: string;
}

export type SharePermitResult =
  | 'shared'
  | 'copied-image'
  | 'copied-text'
  | 'downloaded'
  | 'cancelled'
  | 'failed';

const TONE_COLORS: Record<VerdictTier['tone'], { main: string; soft: string }> = {
  pass: { main: '#236446', soft: 'rgba(35, 100, 70, 0.12)' },
  conditional: { main: '#8d6016', soft: 'rgba(141, 96, 22, 0.14)' },
  fail: { main: '#9b2c2c', soft: 'rgba(155, 44, 44, 0.12)' },
};

async function waitForFonts(timeoutMs = 700): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts?.ready) {
    return;
  }
  try {
    await Promise.race([
      document.fonts.ready.then(() => undefined),
      new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs)),
    ]);
  } catch {
    // Fall back cleanly if FontFaceSet readiness rejects
  }
}

function loadCoverImage(
  src?: string,
  timeoutMs = 800,
): Promise<HTMLImageElement | null> {
  if (!src || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const done = (result: HTMLImageElement | null) => {
      if (settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };
    const timer = window.setTimeout(() => done(null), timeoutMs);
    img.onload = () => done(img.naturalWidth > 0 ? img : null);
    img.onerror = () => done(null);
    img.src = src;
  });
}

function fitTextWithEllipsis(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) {
    return text;
  }
  let truncated = text;
  while (truncated.length > 1 && ctx.measureText(`${truncated}…`).width > maxWidth) {
    truncated = truncated.slice(0, -1).trimEnd();
  }
  return `${truncated}…`;
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCoverCropped(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const targetRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > targetRatio) {
    sw = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / targetRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.save();
  traceRoundedRect(ctx, x, y, w, h, radius);
  ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

function drawCornerAccents(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  right: number,
  bottom: number,
): void {
  const len = 14;
  ctx.save();
  ctx.strokeStyle = '#6f6252';
  ctx.lineWidth = 2;
  ctx.beginPath();
  // Top-left
  ctx.moveTo(left, top + len);
  ctx.lineTo(left, top);
  ctx.lineTo(left + len, top);
  // Top-right
  ctx.moveTo(right - len, top);
  ctx.lineTo(right, top);
  ctx.lineTo(right, top + len);
  // Bottom-left
  ctx.moveTo(left, bottom - len);
  ctx.lineTo(left, bottom);
  ctx.lineTo(left + len, bottom);
  // Bottom-right
  ctx.moveTo(right - len, bottom);
  ctx.lineTo(right, bottom);
  ctx.lineTo(right, bottom - len);
  ctx.stroke();
  ctx.restore();
}

function resolveHeaderTitle(system: GameSystem, examLabel?: string): string {
  return examLabel && examLabel !== FULL_EXAM_LABEL
    ? `${system.name} · ${examLabel}`
    : system.name;
}

export async function renderPermitCanvas(
  params: PermitParams,
): Promise<HTMLCanvasElement | null> {
  const { system, evaluation, playerName, tableName, examLabel } = params;
  const [, coverImg] = await Promise.all([
    waitForFonts(700),
    loadCoverImage(system.coverImage, 800),
  ]);

  const trimmedPlayer = playerName?.replace(/\s+/g, ' ').trim() || '';
  const trimmedTable = tableName?.replace(/\s+/g, ' ').trim() || '';
  const hasPlayer = trimmedPlayer.length > 0;
  const showTopics = evaluation.topicScores.length > 1;
  const topicRows = showTopics ? Math.ceil(evaluation.topicScores.length / 2) : 0;

  const width = 1200;
  const barsStartY = hasPlayer ? 412 : 328;
  const height = showTopics
    ? barsStartY + (topicRows - 1) * 74 + 94
    : hasPlayer
      ? 500
      : 460;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }

  const tonePalette = TONE_COLORS[evaluation.verdict.tone];
  const dateText = new Date().toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const headerTitle = resolveHeaderTitle(system, examLabel);

  // Warm parchment background with subtle vignette
  const bgGradient = ctx.createRadialGradient(
    width * 0.45,
    height * 0.42,
    80,
    width * 0.5,
    height * 0.5,
    width * 0.78,
  );
  bgGradient.addColorStop(0, '#faf6ee');
  bgGradient.addColorStop(1, '#f1e9da');
  ctx.fillStyle = bgGradient;
  ctx.fillRect(0, 0, width, height);

  // Subtle top paper band + hairline
  ctx.fillStyle = '#eae0cd';
  ctx.fillRect(28, 28, width - 56, 86);
  ctx.strokeStyle = '#cbbda5';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(28, 114);
  ctx.lineTo(width - 28, 114);
  ctx.stroke();

  // Double ink frame + corner accents
  ctx.strokeStyle = '#1d1a16';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  ctx.strokeStyle = '#8b7d6b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(38, 38, width - 76, height - 76);

  drawCornerAccents(ctx, 44, 44, width - 44, height - 44);

  // Vertical column divider
  ctx.strokeStyle = 'rgba(139, 125, 107, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(784, 138);
  ctx.lineTo(784, height - 56);
  ctx.stroke();

  // Header band text
  ctx.fillStyle = '#1d1a16';
  const headerFontSize = headerTitle.length > 34 ? 24 : 30;
  ctx.font = `700 ${headerFontSize}px "Noto Sans", system-ui, -apple-system, sans-serif`;
  ctx.fillText(fitTextWithEllipsis(ctx, headerTitle, 680), 68, 80);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#5f5549';
  ctx.font = '500 17px "Noto Sans", system-ui, -apple-system, sans-serif';
  if (trimmedTable) {
    ctx.fillText(dateText, width - 68, 66, 360);
    ctx.fillText(
      fitTextWithEllipsis(ctx, trimmedTable.slice(0, 34), 360),
      width - 68,
      94,
    );
  } else {
    ctx.fillText(dateText, width - 68, 78, 360);
  }
  ctx.textAlign = 'left';

  // Left column: optional player name
  if (hasPlayer) {
    ctx.fillStyle = '#1d1a16';
    const playerText = trimmedPlayer.slice(0, 42);
    let playerFontSize = 38;
    while (playerFontSize > 24) {
      ctx.font = `700 ${playerFontSize}px "Noto Sans", system-ui, -apple-system, sans-serif`;
      if (ctx.measureText(playerText).width <= 680) {
        break;
      }
      playerFontSize -= 2;
    }
    ctx.fillText(fitTextWithEllipsis(ctx, playerText, 680), 68, 186);

    ctx.strokeStyle = '#d6cbb8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(68, 214);
    ctx.lineTo(748, 214);
    ctx.stroke();
  }

  // Score & verdict title
  const scoreY = hasPlayer ? 286 : 202;
  const verdictY = hasPlayer ? 332 : 248;

  ctx.fillStyle = tonePalette.main;
  ctx.font = '800 54px "Noto Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `${evaluation.correctCount}/${evaluation.totalCount} (${evaluation.percent}%)`,
    68,
    scoreY,
    680,
  );

  ctx.fillStyle = '#1d1a16';
  ctx.font = '700 26px "Noto Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(fitTextWithEllipsis(ctx, evaluation.verdict.title, 680), 68, verdictY);

  // Two-column topic breakdown bars
  if (showTopics) {
    const barStartX = 68;
    const barWidth = 324;
    const colGap = 32;
    const rowStep = 74;

    evaluation.topicScores.forEach((topic, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const x = barStartX + col * (barWidth + colGap);
      const y = barsStartY + row * rowStep;
      const topicPalette = TONE_COLORS[topic.tone];

      ctx.fillStyle = '#1d1a16';
      ctx.font = '600 16px "Noto Sans", system-ui, -apple-system, sans-serif';
      ctx.fillText(
        fitTextWithEllipsis(ctx, topic.title, barWidth - 58),
        x,
        y,
      );

      ctx.textAlign = 'right';
      ctx.fillStyle = '#5f5549';
      ctx.font = '700 15px "Noto Sans", system-ui, -apple-system, sans-serif';
      ctx.fillText(`${topic.correct}/${topic.total}`, x + barWidth, y, 52);
      ctx.textAlign = 'left';

      // Pill track
      traceRoundedRect(ctx, x, y + 12, barWidth, 12, 6);
      ctx.fillStyle = '#e6ddcc';
      ctx.fill();
      ctx.strokeStyle = '#d5c9b4';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Pill fill
      if (topic.percent > 0) {
        const fillW = Math.max(12, Math.round((barWidth * topic.percent) / 100));
        traceRoundedRect(ctx, x, y + 12, fillW, 12, 6);
        ctx.fillStyle = topicPalette.main;
        ctx.fill();
      }
    });
  }

  // Right column: framed 3:4 cover + angled inked stamp
  const cx = 966;
  const innerTop = 134;
  const innerH = height - 188;
  const stampWidth = 304;
  const stampHeight = innerH >= 340 ? 94 : 84;
  const gap = innerH >= 340 ? 30 : 22;

  let stampCenterY = innerTop + innerH / 2;

  if (coverImg) {
    const coverH = Math.max(120, Math.min(248, innerH - stampHeight - gap - 24));
    const coverW = Math.round(coverH * 0.75);
    const blockTop =
      innerTop + Math.round((innerH - (coverH + gap + stampHeight)) / 2);
    const coverX = Math.round(cx - coverW / 2);

    ctx.save();
    ctx.shadowColor = 'rgba(29, 26, 22, 0.18)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 6;
    traceRoundedRect(ctx, coverX, blockTop, coverW, coverH, 8);
    ctx.fillStyle = '#dfd5c3';
    ctx.fill();
    ctx.restore();

    drawCoverCropped(ctx, coverImg, coverX, blockTop, coverW, coverH, 8);

    traceRoundedRect(ctx, coverX, blockTop, coverW, coverH, 8);
    ctx.strokeStyle = '#2c261f';
    ctx.lineWidth = 2;
    ctx.stroke();

    stampCenterY = blockTop + coverH + gap + stampHeight / 2;
  }

  ctx.save();
  ctx.translate(cx, stampCenterY);
  ctx.rotate(-0.08);

  traceRoundedRect(ctx, -stampWidth / 2, -stampHeight / 2, stampWidth, stampHeight, 10);
  ctx.fillStyle = tonePalette.soft;
  ctx.fill();
  ctx.strokeStyle = tonePalette.main;
  ctx.lineWidth = 4.5;
  ctx.stroke();

  traceRoundedRect(
    ctx,
    -stampWidth / 2 + 7,
    -stampHeight / 2 + 7,
    stampWidth - 14,
    stampHeight - 14,
    6,
  );
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = tonePalette.main;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 23px "Noto Sans", system-ui, -apple-system, sans-serif';
  ctx.fillText(
    fitTextWithEllipsis(ctx, evaluation.verdict.stamp, stampWidth - 32),
    0,
    1,
  );
  ctx.restore();

  return canvas;
}

export async function renderPermitPngBlob(
  params: PermitParams,
): Promise<Blob | null> {
  const canvas = await renderPermitCanvas(params);
  if (!canvas || typeof canvas.toBlob !== 'function') {
    return null;
  }
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png'),
  );
}

export function buildShareText(params: PermitParams): string {
  const { system, evaluation, playerName, examLabel } = params;
  const headerTitle = resolveHeaderTitle(system, examLabel);
  const trimmedPlayer = playerName?.replace(/\s+/g, ' ').trim() || '';
  const playerPart = trimmedPlayer ? ` · ${trimmedPlayer}` : '';
  const summary = `${headerTitle}${playerPart} — ${evaluation.correctCount}/${evaluation.totalCount} (${evaluation.percent}%) · ${evaluation.verdict.stamp}`;

  if (typeof window === 'undefined') {
    return summary;
  }
  const url = `${window.location.origin}${window.location.pathname}#/${encodeURIComponent(system.id)}`;
  return `${summary}\n${url}`;
}

function triggerDownloadHref(
  href: string,
  filename: string,
  revokeAfter: boolean,
): void {
  const link = document.createElement('a');
  link.download = filename;
  link.href = href;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (revokeAfter) {
    window.setTimeout(() => URL.revokeObjectURL(href), 1500);
  }
}

export async function downloadPermitPng(params: PermitParams): Promise<boolean> {
  const canvas = await renderPermitCanvas(params);
  if (!canvas) {
    return false;
  }

  const filename = `permit-${params.system.id}.png`;
  if (typeof canvas.toBlob === 'function' && typeof URL.createObjectURL === 'function') {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png'),
    );
    if (blob) {
      const objectUrl = URL.createObjectURL(blob);
      triggerDownloadHref(objectUrl, filename, true);
      return true;
    }
  }

  triggerDownloadHref(canvas.toDataURL('image/png'), filename, false);
  return true;
}

export async function sharePermit(params: PermitParams): Promise<SharePermitResult> {
  const filename = `permit-${params.system.id}.png`;
  const title = resolveHeaderTitle(params.system, params.examLabel);
  const shareText = buildShareText(params);

  // Preserve synchronous user activation on Safari when copying image via ClipboardItem Promise
  const canTryShareFiles =
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    typeof File !== 'undefined';

  if (!canTryShareFiles && typeof navigator !== 'undefined' && typeof navigator.clipboard?.write === 'function' && typeof ClipboardItem !== 'undefined') {
    try {
      const blobPromise = renderPermitPngBlob(params).then((b) => {
        if (!b) {
          throw new Error('Failed to render PNG blob');
        }
        return b;
      });
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blobPromise }),
      ]);
      return 'copied-image';
    } catch {
      // Fall through to resolved blob attempts and text/download fallbacks
    }
  }

  const blob = await renderPermitPngBlob(params);

  if (blob && canTryShareFiles) {
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title,
          text: shareText,
        });
        return 'shared';
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled';
      }
    }
  }

  if (
    blob &&
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.write === 'function' &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      return 'copied-image';
    } catch {
      // Fall back to text clipboard
    }
  }

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(shareText);
      return 'copied-text';
    } catch {
      // Fall back to download
    }
  }

  if (blob && typeof URL.createObjectURL === 'function') {
    const objectUrl = URL.createObjectURL(blob);
    triggerDownloadHref(objectUrl, filename, true);
    return 'downloaded';
  }

  const ok = await downloadPermitPng(params);
  return ok ? 'downloaded' : 'failed';
}
