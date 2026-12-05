import type { GameSystem, VerdictTier } from '../types/quiz';
import { FULL_EXAM_LABEL, type QuizEvaluation } from './quizLogic';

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

export async function downloadPermitPng(params: {
  system: GameSystem;
  evaluation: QuizEvaluation;
  playerName?: string;
  tableName?: string;
  examLabel?: string;
}): Promise<boolean> {
  await waitForFonts();

  const { system, evaluation, playerName, tableName, examLabel } = params;
  const trimmedPlayer = playerName?.replace(/\s+/g, ' ').trim() || '';
  const trimmedTable = tableName?.replace(/\s+/g, ' ').trim() || '';
  const hasPlayer = trimmedPlayer.length > 0;
  const showTopics = evaluation.topicScores.length > 1;
  const topicRows = showTopics ? Math.ceil(evaluation.topicScores.length / 2) : 0;
  const extraRows = Math.max(0, topicRows - 2);

  const width = 1200;
  const height = showTopics
    ? (hasPlayer ? 675 : 595) + extraRows * 72
    : hasPlayer
      ? 475
      : 395;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return false;
  }

  const tonePalette = TONE_COLORS[evaluation.verdict.tone];
  const dateText = new Date().toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const headerTitle =
    examLabel && examLabel !== FULL_EXAM_LABEL
      ? `${system.name} · ${examLabel}`
      : system.name;

  // Parchment background
  ctx.fillStyle = '#f6f1e7';
  ctx.fillRect(0, 0, width, height);

  // Subtle top paper band
  ctx.fillStyle = '#ede4d3';
  ctx.fillRect(28, 28, width - 56, 86);

  // Double ink frame
  ctx.strokeStyle = '#1d1a16';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  ctx.strokeStyle = '#8b7d6b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(38, 38, width - 76, height - 76);

  // Header: adaptive font size avoids squeezing long topic titles
  ctx.fillStyle = '#1d1a16';
  const headerFontSize = headerTitle.length > 34 ? 24 : 30;
  ctx.font = `700 ${headerFontSize}px "Playfair Display", Georgia, serif`;
  ctx.fillText(fitTextWithEllipsis(ctx, headerTitle, 680), 64, 80);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#5f5549';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  if (trimmedTable) {
    ctx.fillText(dateText, width - 64, 68, 360);
    ctx.fillText(fitTextWithEllipsis(ctx, trimmedTable.slice(0, 34), 360), width - 64, 96);
  } else {
    ctx.fillText(dateText, width - 64, 80, 360);
  }
  ctx.textAlign = 'left';

  if (hasPlayer) {
    ctx.fillStyle = '#1d1a16';
    const playerText = trimmedPlayer.slice(0, 42);
    let playerFontSize = 42;
    while (playerFontSize > 24) {
      ctx.font = `700 ${playerFontSize}px "Playfair Display", Georgia, serif`;
      if (ctx.measureText(playerText).width <= 660) {
        break;
      }
      playerFontSize -= 2;
    }
    ctx.fillText(fitTextWithEllipsis(ctx, playerText, 660), 64, 192);

    ctx.strokeStyle = '#d6cbb8';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(64, 224);
    ctx.lineTo(740, 224);
    ctx.stroke();
  }

  const scoreY = hasPlayer ? 296 : 216;
  const verdictY = hasPlayer ? 344 : 266;
  const barsStartY = hasPlayer ? 438 : 360;

  // Score & short verdict title
  ctx.fillStyle = tonePalette.main;
  ctx.font = '700 50px "JetBrains Mono", monospace';
  ctx.fillText(
    `${evaluation.correctCount}/${evaluation.totalCount} (${evaluation.percent}%)`,
    64,
    scoreY,
    660,
  );

  ctx.fillStyle = '#1d1a16';
  ctx.font = '700 26px "Playfair Display", Georgia, serif';
  ctx.fillText(evaluation.verdict.title, 64, verdictY, 660);

  // Topic breakdown bars (when more than 1 topic was tested)
  if (showTopics) {
    const barStartX = 64;
    const barWidth = 310;
    evaluation.topicScores.forEach((topic, index) => {
      const col = index % 2;
      const row = Math.floor(index / 2);
      const x = barStartX + col * 345;
      const y = barsStartY + row * 72;
      const topicPalette = TONE_COLORS[topic.tone];

      ctx.fillStyle = '#1d1a16';
      ctx.font = '600 16px "Inter", sans-serif';
      ctx.fillText(topic.title, x, y, barWidth - 54);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#5f5549';
      ctx.font = '700 15px "JetBrains Mono", monospace';
      ctx.fillText(`${topic.correct}/${topic.total}`, x + barWidth, y, 50);
      ctx.textAlign = 'left';

      ctx.fillStyle = '#e5dccb';
      ctx.fillRect(x, y + 12, barWidth, 12);

      ctx.fillStyle = topicPalette.main;
      ctx.fillRect(x, y + 12, Math.round((barWidth * topic.percent) / 100), 12);
    });
  }

  // Angled rubber stamp on the right
  const stampCenterY = showTopics
    ? hasPlayer
      ? 315
      : 270
    : hasPlayer
      ? 275
      : 238;
  ctx.save();
  ctx.translate(955, stampCenterY);
  ctx.rotate(-0.14);

  const stampWidth = 320;
  const stampHeight = 104;
  ctx.fillStyle = tonePalette.soft;
  ctx.fillRect(-stampWidth / 2, -stampHeight / 2, stampWidth, stampHeight);

  ctx.strokeStyle = tonePalette.main;
  ctx.lineWidth = 5;
  ctx.strokeRect(-stampWidth / 2, -stampHeight / 2, stampWidth, stampHeight);

  ctx.lineWidth = 1.5;
  ctx.strokeRect(
    -stampWidth / 2 + 8,
    -stampHeight / 2 + 8,
    stampWidth - 16,
    stampHeight - 16,
  );

  ctx.fillStyle = tonePalette.main;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.fillText(evaluation.verdict.stamp, 0, 1, stampWidth - 32);
  ctx.restore();

  const filename = `permit-${system.id}.png`;
  const triggerHrefDownload = (href: string, revokeAfter: boolean) => {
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
  };

  if (typeof canvas.toBlob === 'function' && typeof URL.createObjectURL === 'function') {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/png'),
    );
    if (blob) {
      const objectUrl = URL.createObjectURL(blob);
      triggerHrefDownload(objectUrl, true);
      return true;
    }
  }

  triggerHrefDownload(canvas.toDataURL('image/png'), false);
  return true;
}
