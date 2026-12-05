import type { GameSystem, VerdictTier } from '../types/quiz';
import type { QuizEvaluation } from './quizLogic';

const TONE_COLORS: Record<VerdictTier['tone'], { main: string; soft: string }> = {
  pass: { main: '#236446', soft: 'rgba(35, 100, 70, 0.12)' },
  conditional: { main: '#8d6016', soft: 'rgba(141, 96, 22, 0.14)' },
  fail: { main: '#9b2c2c', soft: 'rgba(155, 44, 44, 0.12)' },
};

export async function downloadPermitPng(params: {
  system: GameSystem;
  evaluation: QuizEvaluation;
  playerName?: string;
  tableName?: string;
  examLabel?: string;
}): Promise<boolean> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Fall back cleanly if FontFaceSet readiness rejects
    }
  }

  const { system, evaluation, playerName, tableName, examLabel } = params;
  const trimmedPlayer = playerName?.trim() || '';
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
    examLabel && examLabel !== 'Полный экзамен'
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
  ctx.fillText(headerTitle, 64, 80, 680);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#5f5549';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  if (tableName?.trim()) {
    ctx.fillText(dateText, width - 64, 68, 360);
    ctx.fillText(tableName.trim().slice(0, 34), width - 64, 96, 360);
  } else {
    ctx.fillText(dateText, width - 64, 80, 360);
  }
  ctx.textAlign = 'left';

  if (hasPlayer) {
    ctx.fillStyle = '#1d1a16';
    ctx.font = '700 42px "Playfair Display", Georgia, serif';
    ctx.fillText(trimmedPlayer.slice(0, 42), 64, 192, 660);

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

  const link = document.createElement('a');
  link.download = `permit-${system.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  return true;
}
