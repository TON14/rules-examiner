import type { GameSystem, VerdictTier } from '../types/quiz';
import type { QuizEvaluation } from './quizLogic';

const TONE_COLORS: Record<VerdictTier['tone'], { main: string; soft: string }> = {
  pass: { main: '#236446', soft: 'rgba(35, 100, 70, 0.12)' },
  conditional: { main: '#b07d2b', soft: 'rgba(176, 125, 43, 0.14)' },
  fail: { main: '#9b2c2c', soft: 'rgba(155, 44, 44, 0.12)' },
};

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) {
        lines.push(current);
      }
      current = word;
    }
  }
  if (current) {
    lines.push(current);
  }
  return lines;
}

export function downloadPermitPng(params: {
  system: GameSystem;
  evaluation: QuizEvaluation;
  playerName?: string;
  tableName?: string;
}): void {
  const { system, evaluation, playerName, tableName } = params;
  const width = 1200;
  const height = 675;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return;
  }

  const tonePalette = TONE_COLORS[evaluation.verdict.tone];
  const displayPlayer = playerName?.trim() || 'Безымянный авантюрист';
  const dateText = new Date().toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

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

  // Header
  ctx.fillStyle = '#5c5347';
  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillText('ГИЛЬДИЯ ВЕДУЩИХ  •  ДОПУСК К ИГРОВОМУ СТОЛУ', 64, 66);

  ctx.fillStyle = '#1d1a16';
  ctx.font = '700 28px "Playfair Display", Georgia, serif';
  ctx.fillText(`Удостоверение: ${system.name} (${system.diceNotation})`, 64, 100);

  // Metadata right side in header
  ctx.textAlign = 'right';
  ctx.fillStyle = '#5c5347';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(`ДАТА: ${dateText}`, width - 64, 70);
  if (tableName?.trim()) {
    ctx.fillText(`СТОЛ: ${tableName.trim().slice(0, 34)}`, width - 64, 98);
  }
  ctx.textAlign = 'left';

  // Player block
  ctx.fillStyle = '#5c5347';
  ctx.font = '600 15px "Inter", sans-serif';
  ctx.fillText('ВЫДАНО ИГРОКУ', 64, 160);

  ctx.fillStyle = '#1d1a16';
  ctx.font = '700 38px "Playfair Display", Georgia, serif';
  ctx.fillText(displayPlayer.slice(0, 36), 64, 206);

  // Divider
  ctx.strokeStyle = '#d6cbb8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(64, 232);
  ctx.lineTo(740, 232);
  ctx.stroke();

  // Score & verdict title
  ctx.fillStyle = tonePalette.main;
  ctx.font = '700 44px "JetBrains Mono", monospace';
  ctx.fillText(`${evaluation.correctCount}/${evaluation.totalCount} (${evaluation.percent}%)`, 64, 294);

  ctx.fillStyle = '#1d1a16';
  ctx.font = '700 24px "Playfair Display", Georgia, serif';
  ctx.fillText(evaluation.verdict.title, 64, 338);

  // Verdict subtitle wrapped
  ctx.fillStyle = '#474037';
  ctx.font = '400 17px "Inter", sans-serif';
  const subtitleLines = wrapText(ctx, evaluation.verdict.subtitle, 660).slice(0, 3);
  subtitleLines.forEach((line, index) => {
    ctx.fillText(line, 64, 372 + index * 25);
  });

  // Topic breakdown on bottom-left
  ctx.fillStyle = '#5c5347';
  ctx.font = '700 14px "JetBrains Mono", monospace';
  ctx.fillText('РЕЗУЛЬТАТЫ ПО РАЗДЕЛАМ:', 64, 472);

  const barStartX = 64;
  const barWidth = 310;
  evaluation.topicScores.slice(0, 4).forEach((topic, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = barStartX + col * 345;
    const y = 502 + row * 58;

    ctx.fillStyle = '#1d1a16';
    ctx.font = '600 15px "Inter", sans-serif';
    ctx.fillText(`${topic.title}`, x, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#5c5347';
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.fillText(`${topic.correct}/${topic.total}`, x + barWidth, y);
    ctx.textAlign = 'left';

    ctx.fillStyle = '#e5dccb';
    ctx.fillRect(x, y + 10, barWidth, 10);

    ctx.fillStyle = tonePalette.main;
    ctx.fillRect(x, y + 10, Math.round((barWidth * topic.percent) / 100), 10);
  });

  // Angled rubber stamp on the right
  ctx.save();
  ctx.translate(955, 295);
  ctx.rotate(-0.14);

  const stampWidth = 310;
  const stampHeight = 112;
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
  ctx.font = '700 24px "JetBrains Mono", monospace';
  ctx.fillText(evaluation.verdict.stamp, 0, -2);

  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(`${system.name.toUpperCase()} • ${dateText}`, 0, 28);
  ctx.restore();

  // Footer license note
  ctx.textAlign = 'left';
  ctx.fillStyle = '#73685a';
  ctx.font = '400 12px "Inter", sans-serif';
  ctx.fillText(system.licenseNotice, 64, height - 48);

  const link = document.createElement('a');
  link.download = `permit-${system.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
