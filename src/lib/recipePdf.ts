import { jsPDF } from 'jspdf';
import type { Language } from '../i18n';

export interface CoffeeRecipePdfInput {
  lang: Language;
  drinkTitle: string;
  baseName: string;
  originName: string;
  milkName: string;
  tempName: string;
  sizeName: string;
  flavorName: string;
  sweetName: string;
  acidity: number;
  body: number;
  sweetnessPct: number;
  totalPrice: number;
  totalCalories: number;
  currency: string;
  kcalLabel: string;
  isIced?: boolean;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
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

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.length ? lines : [text];
}

function sanitizeFilename(raw: string): string {
  const ascii = raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii || 'custom-brew';
}

export async function downloadCoffeeRecipePdf(input: CoffeeRecipePdfInput): Promise<void> {
  const isAr = input.lang === 'ar';
  const dateStr = new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date());

  // Wait briefly for web fonts (Cairo / Playfair Display / Plus Jakarta Sans) so Arabic & Latin glyphs render crisply
  try {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await Promise.race([
        document.fonts.ready,
        new Promise((resolve) => setTimeout(resolve, 600)),
      ]);
    }
  } catch {
    // Ignore font readiness failures and continue with system fallback
  }

  const width = 1240;
  const height = 1754; // Exact A4 portrait aspect ratio (210 x 297 mm)
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  if (!ctx) {
    // Minimal fallback if 2D context is unavailable
    pdf.setFontSize(18);
    pdf.text('SAMMAR Roastery - Custom Coffee Recipe', 20, 25);
    pdf.setFontSize(12);
    pdf.text(`Drink: ${input.drinkTitle}`, 20, 40);
    pdf.text(`Base: ${input.baseName}`, 20, 50);
    pdf.text(`Origin: ${input.originName}`, 20, 60);
    pdf.text(`Milk & Temp: ${input.milkName} / ${input.tempName}`, 20, 70);
    pdf.text(`Size: ${input.sizeName}`, 20, 80);
    pdf.text(`Flavor: ${input.flavorName} (${input.sweetName})`, 20, 90);
    pdf.text(`Price: ${input.totalPrice} ${input.currency}`, 20, 105);
    pdf.save(`sammar-recipe-${sanitizeFilename(input.drinkTitle)}.pdf`);
    return;
  }

  const fontPrimary = isAr
    ? '"Cairo", system-ui, -apple-system, sans-serif'
    : '"Plus Jakarta Sans", system-ui, -apple-system, sans-serif';
  const fontDisplay = isAr
    ? '"Cairo", system-ui, sans-serif'
    : '"Playfair Display", Georgia, serif';

  const padX = 76;
  const contentW = width - padX * 2;
  const alignStart: CanvasTextAlign = isAr ? 'right' : 'left';
  const alignEnd: CanvasTextAlign = isAr ? 'left' : 'right';
  const startX = isAr ? width - padX : padX;
  const endX = isAr ? padX : width - padX;

  ctx.direction = isAr ? 'rtl' : 'ltr';

  // Cream Paper Background
  ctx.fillStyle = '#FAF8F5';
  ctx.fillRect(0, 0, width, height);

  // Outer Editorial Frame
  ctx.strokeStyle = '#E4DDD3';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 32, 32, width - 64, height - 64, 24);
  ctx.stroke();

  // Top Header Dark Espresso Card
  ctx.fillStyle = '#231914';
  drawRoundedRect(ctx, 32, 32, width - 64, 290, 24);
  ctx.fill();
  // Square off bottom corners of header to join nicely or keep inset card look
  ctx.fillStyle = '#9A5B25';
  ctx.fillRect(32, 314, width - 64, 8);

  // Header Brand Text
  ctx.textBaseline = 'top';
  ctx.textAlign = alignStart;
  ctx.fillStyle = '#D89B62';
  ctx.font = `600 22px ${fontPrimary}`;
  ctx.fillText(
    isAr ? 'محمصة ومطبخ سمّار · استوديو القهوة' : 'SAMMAR KITCHEN & ROASTERY · COFFEE STUDIO',
    startX,
    78
  );

  ctx.fillStyle = '#FAF8F5';
  ctx.font = `700 54px ${fontDisplay}`;
  ctx.fillText(
    isAr ? 'بطاقة وصفة القهوة المخصصة' : 'Custom Coffee Recipe Card',
    startX,
    120
  );

  ctx.fillStyle = '#E4DDD3';
  ctx.font = `400 24px ${fontPrimary}`;
  ctx.fillText(
    isAr
      ? 'مواصفات التحضير الدقيقة للاستخلاص داخل المحمصة أو في المنزل'
      : 'Precision roast, extraction, and infusion specifications crafted at our roastery bar',
    startX,
    198
  );

  // Header Right/Left Date & Price Pill
  ctx.textAlign = alignEnd;
  ctx.fillStyle = '#D89B62';
  ctx.font = `600 20px ${fontPrimary}`;
  ctx.fillText(dateStr, endX, 78);

  ctx.fillStyle = '#FAF8F5';
  ctx.font = `700 42px ${fontPrimary}`;
  ctx.fillText(`${input.totalPrice} ${input.currency}`, endX, 126);

  ctx.fillStyle = '#E4DDD3';
  ctx.font = `500 22px ${fontPrimary}`;
  ctx.fillText(`${input.totalCalories} ${input.kcalLabel}`, endX, 184);

  // Selected Drink Hero Box
  let cursorY = 368;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, padX, cursorY, contentW, 188, 18);
  ctx.fill();
  ctx.strokeStyle = '#E4DDD3';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = alignStart;
  ctx.fillStyle = '#9A5B25';
  ctx.font = `700 20px ${fontPrimary}`;
  ctx.fillText(isAr ? 'اسم المشروب المختار' : 'SIGNATURE BREW NAME', isAr ? width - padX - 36 : padX + 36, cursorY + 32);

  ctx.fillStyle = '#231914';
  ctx.font = `700 46px ${fontDisplay}`;
  ctx.fillText(input.drinkTitle, isAr ? width - padX - 36 : padX + 36, cursorY + 70);

  ctx.fillStyle = '#5C4D44';
  ctx.font = `500 24px ${fontPrimary}`;
  ctx.fillText(
    `${input.baseName} · ${input.sizeName} · ${input.tempName}`,
    isAr ? width - padX - 36 : padX + 36,
    cursorY + 132
  );

  // Recipe Specifications 2x3 Grid
  cursorY = 594;
  ctx.textAlign = alignStart;
  ctx.fillStyle = '#231914';
  ctx.font = `700 28px ${fontPrimary}`;
  ctx.fillText(isAr ? 'مكونات ومواصفات التحضير' : 'Recipe Specifications', startX, cursorY);

  cursorY += 52;
  const specs: Array<{ label: string; value: string }> = [
    {
      label: isAr ? '١. الأساس والاستخلاص' : '01. Extraction & Base',
      value: input.baseName,
    },
    {
      label: isAr ? '٢. منشأ البن والتحميص' : '02. Bean Origin & Roast',
      value: input.originName,
    },
    {
      label: isAr ? '٣. نوع الحليب' : '03. Milk Texture',
      value: input.milkName,
    },
    {
      label: isAr ? '٤. الحرارة وحجم الكوب' : '04. Temperature & Size',
      value: `${input.tempName} · ${input.sizeName}`,
    },
    {
      label: isAr ? '٥. الإضافة الطبيعية' : '05. Natural Infusion',
      value: input.flavorName,
    },
    {
      label: isAr ? '٦. درجة الحلاوة' : '06. Sweetness Level',
      value: input.sweetName,
    },
  ];

  const colGap = 28;
  const rowGap = 24;
  const cardW = (contentW - colGap) / 2;
  const cardH = 144;

  specs.forEach((spec, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    // In RTL, place index 0 on the right column, index 1 on the left column
    const visualCol = isAr ? 1 - col : col;
    const x = padX + visualCol * (cardW + colGap);
    const y = cursorY + row * (cardH + rowGap);

    ctx.fillStyle = '#FFFFFF';
    drawRoundedRect(ctx, x, y, cardW, cardH, 16);
    ctx.fill();
    ctx.strokeStyle = '#E4DDD3';
    ctx.lineWidth = 2;
    ctx.stroke();

    const textX = isAr ? x + cardW - 28 : x + 28;
    ctx.textAlign = alignStart;
    ctx.fillStyle = '#9A5B25';
    ctx.font = `700 20px ${fontPrimary}`;
    ctx.fillText(spec.label, textX, y + 26);

    ctx.fillStyle = '#231914';
    ctx.font = `600 25px ${fontPrimary}`;
    const lines = wrapLines(ctx, spec.value, cardW - 56, 2);
    lines.forEach((line, lineIdx) => {
      ctx.fillText(line, textX, y + 66 + lineIdx * 34);
    });
  });

  // Flavor Balance Profile Card
  cursorY += 3 * cardH + 2 * rowGap + 42;
  ctx.fillStyle = '#231914';
  drawRoundedRect(ctx, padX, cursorY, contentW, 290, 18);
  ctx.fill();

  const innerStartX = isAr ? width - padX - 36 : padX + 36;
  const innerEndX = isAr ? padX + 36 : width - padX - 36;

  ctx.textAlign = alignStart;
  ctx.fillStyle = '#D89B62';
  ctx.font = `700 22px ${fontPrimary}`;
  ctx.fillText(
    isAr ? 'مؤشر توازن النكهة والمذاق' : 'TASTING & FLAVOR BALANCE PROFILE',
    innerStartX,
    cursorY + 32
  );

  const meters = [
    { label: isAr ? 'الحموضة المشرقة' : 'Bright Acidity', pct: input.acidity },
    { label: isAr ? 'القوام والامتلاء' : 'Body & Texture', pct: input.body },
    { label: isAr ? 'مستوى الحلاوة' : 'Sweetness Level', pct: input.sweetnessPct },
  ];

  const barWidth = contentW - 72;
  const barLeft = padX + 36;

  meters.forEach((m, idx) => {
    const my = cursorY + 84 + idx * 62;
    ctx.textAlign = alignStart;
    ctx.fillStyle = '#FAF8F5';
    ctx.font = `600 22px ${fontPrimary}`;
    ctx.fillText(m.label, innerStartX, my);

    ctx.textAlign = alignEnd;
    ctx.fillStyle = '#D89B62';
    ctx.font = `700 22px ${fontPrimary}`;
    ctx.fillText(`${m.pct}%`, innerEndX, my);

    const trackY = my + 34;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    drawRoundedRect(ctx, barLeft, trackY, barWidth, 14, 7);
    ctx.fill();

    const fillW = Math.max(14, Math.round((barWidth * Math.min(100, Math.max(0, m.pct))) / 100));
    const fillX = isAr ? barLeft + (barWidth - fillW) : barLeft;
    ctx.fillStyle = '#D89B62';
    drawRoundedRect(ctx, fillX, trackY, fillW, 14, 7);
    ctx.fill();
  });

  // Barista Notes Box
  cursorY += 322;
  ctx.fillStyle = '#F2EDE6';
  drawRoundedRect(ctx, padX, cursorY, contentW, 136, 16);
  ctx.fill();
  ctx.strokeStyle = '#E4DDD3';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = alignStart;
  ctx.fillStyle = '#9A5B25';
  ctx.font = `700 20px ${fontPrimary}`;
  ctx.fillText(
    isAr ? 'ملاحظات الباريستا للتحضير' : 'BARISTA PREPARATION NOTES',
    innerStartX,
    cursorY + 24
  );

  ctx.fillStyle = '#5C4D44';
  ctx.font = `500 22px ${fontPrimary}`;
  const noteText = isAr
    ? input.isIced
      ? `يُقدّم مبرداً فوق مكعبات ثلج صافية مع ${input.milkName} و${input.flavorName} للحفاظ على توازن ${input.originName}.`
      : `يُستخلص طازجاً بدرجة حرارة متوازنة ويمزج مع ${input.milkName} و${input.flavorName} بدرجة حلاوة (${input.sweetName}).`
    : input.isIced
      ? `Serve over crystal ice cubes with ${input.milkName} and ${input.flavorName} to highlight the clarity of ${input.originName}.`
      : `Brew fresh at balanced extraction temperature, fold with silky ${input.milkName} and ${input.flavorName} (${input.sweetName}).`;
  const noteLines = wrapLines(ctx, noteText, contentW - 72, 2);
  noteLines.forEach((line, idx) => {
    ctx.fillText(line, innerStartX, cursorY + 60 + idx * 32);
  });

  // Footer Bar
  ctx.strokeStyle = '#E4DDD3';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, height - 108);
  ctx.lineTo(width - padX, height - 108);
  ctx.stroke();

  ctx.textAlign = alignStart;
  ctx.fillStyle = '#5C4D44';
  ctx.font = `600 20px ${fontPrimary}`;
  ctx.fillText(
    isAr ? 'سمّار للمطبخ والمحمصة · قهوة مختصة محمصة طازجاً' : 'SAMMAR Kitchen & Roastery · Freshly Roasted Specialty Coffee',
    startX,
    height - 84
  );

  ctx.textAlign = alignEnd;
  ctx.fillStyle = '#9A5B25';
  ctx.font = `700 20px ${fontPrimary}`;
  ctx.fillText('SAMMAR STUDIO', endX, height - 84);

  const imgData = canvas.toDataURL('image/png', 1.0);
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
  pdf.save(`sammar-recipe-${sanitizeFilename(input.drinkTitle)}.pdf`);
}
