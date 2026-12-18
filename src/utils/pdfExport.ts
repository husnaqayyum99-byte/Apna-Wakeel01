import { jsPDF } from 'jspdf';
import type { AppLanguage, RoadmapPayload } from '../types/legal.ts';

function hasNonLatinScript(text: string): boolean {
  return /[^\u0000-\u024F\s\p{P}]/u.test(text);
}

function renderUrduToCanvasImage(roadmap: RoadmapPayload): string | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  const width = 1240;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const lines: Array<{ text: string; bold?: boolean; size?: number; color?: string }> = [
    { text: 'اپنا وکیل — قانونی رہنمائی ایکشن پلان', bold: true, size: 32, color: '#0F172A' },
    { text: `${roadmap.jurisdiction} · ${roadmap.district} · ${roadmap.domainLabel}`, size: 20, color: '#475569' },
    { text: ' ', size: 12 },
    { text: roadmap.summaryTitle, bold: true, size: 26, color: '#0F172A' },
    { text: roadmap.plainLanguageSummary, size: 20, color: '#1E293B' },
    { text: ' ', size: 12 },
    { text: `ذمہ دار دفتر: ${roadmap.authority.departmentName}`, bold: true, size: 22, color: '#0F172A' },
    { text: `پتہ / رہنمائی: ${roadmap.authority.addressGuidance}`, size: 19, color: '#334155' },
    { text: `رابطہ: ${roadmap.authority.contactNumber}`, size: 19, color: '#059669' },
    { text: ' ', size: 12 },
    { text: 'مرحلہ وار طریقہ کار:', bold: true, size: 23, color: '#D97706' },
    ...roadmap.steps.map((s) => ({
      text: `${s.stepNumber}. ${s.title} — ${s.description} (${s.estimatedTime})`,
      size: 19,
      color: '#1E293B',
    })),
    { text: ' ', size: 12 },
    { text: 'ضروری دستاویزات:', bold: true, size: 23, color: '#0F172A' },
    ...roadmap.documents.map((d) => ({
      text: `• ${d.name}: ${d.details}`,
      size: 19,
      color: '#1E293B',
    })),
    { text: ' ', size: 12 },
    { text: `انتباہ: ${roadmap.disclaimer}`, size: 17, color: '#64748B' },
  ];

  const wrapped: Array<{ text: string; bold?: boolean; size: number; color: string }> = [];
  const maxWidth = width - 120;

  for (const item of lines) {
    const size = item.size ?? 20;
    const color = item.color ?? '#1E293B';
    ctx.font = `${item.bold ? '700' : '400'} ${size}px "Noto Sans Urdu", "Plus Jakarta Sans", sans-serif`;
    const words = item.text.split(' ');
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        wrapped.push({ text: current, bold: item.bold, size, color });
        current = word;
      } else {
        current = test;
      }
    }
    if (current) wrapped.push({ text: current, bold: item.bold, size, color });
  }

  const totalHeight = Math.max(900, wrapped.length * 38 + 140);
  canvas.width = width;
  canvas.height = totalHeight;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, totalHeight);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, width, 14);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(0, 14, width, 4);

  let y = 80;
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  for (const line of wrapped) {
    ctx.font = `${line.bold ? '700' : '400'} ${line.size}px "Noto Sans Urdu", "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, width - 60, y);
    y += line.size + 16;
  }

  return canvas.toDataURL('image/png');
}

export function exportRoadmapPdf(
  roadmap: RoadmapPayload,
  language: AppLanguage,
  checkedDocs: string[] = [],
  completedSteps: number[] = [],
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  if (language === 'ur' || hasNonLatinScript(roadmap.summaryTitle)) {
    const dataUrl = renderUrduToCanvasImage(roadmap);
    if (dataUrl) {
      const imgProps = doc.getImageProperties(dataUrl);
      const pdfImgWidth = pageWidth - 40;
      const pdfImgHeight = (imgProps.height * pdfImgWidth) / imgProps.width;
      doc.addImage(dataUrl, 'PNG', 20, 20, pdfImgWidth, Math.min(pdfImgHeight, pageHeight - 40));
      doc.save(`apna-wakeel-${roadmap.domain}-${Date.now()}.pdf`);
      return;
    }
  }

  const margin = 44;
  const maxTextWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 50) {
      doc.addPage();
      y = 48;
    }
  };

  // Top Civic Header Bar
  doc.setFillColor(15, 23, 42); // #0F172A
  doc.rect(0, 0, pageWidth, 68, 'F');
  doc.setFillColor(217, 119, 6); // #D97706
  doc.rect(0, 68, pageWidth, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('APNA WAKEEL — ACTION PLAN', margin, 32);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `${roadmap.jurisdiction} | ${roadmap.district} | ${roadmap.domainLabel} | Generated ${new Date().toLocaleDateString()}`,
    margin,
    50,
  );

  y = 98;

  // Title & Summary
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(roadmap.summaryTitle, maxTextWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 19 + 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(30, 41, 59);
  const summaryLines = doc.splitTextToSize(roadmap.plainLanguageSummary, maxTextWidth);
  doc.text(summaryLines, margin, y);
  y += summaryLines.length * 14 + 14;

  // Disclaimer Box
  ensureSpace(48);
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  const discLines = doc.splitTextToSize(`Legal Information Notice: ${roadmap.disclaimer}`, maxTextWidth - 20);
  const boxHeight = discLines.length * 13 + 16;
  doc.rect(margin, y, maxTextWidth, boxHeight, 'FD');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(discLines, margin + 10, y + 14);
  y += boxHeight + 18;

  // Authority Card
  ensureSpace(95);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`RESPONSIBLE AUTHORITY [${roadmap.authority.verificationStatus.toUpperCase()}]`, margin, y);
  y += 16;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(roadmap.authority.departmentName, margin, y);
  y += 14;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const authLines = [
    `Where to go: ${roadmap.authority.addressGuidance}`,
    `Contact: ${roadmap.authority.contactNumber}`,
    `Hours: ${roadmap.authority.officeHours}`,
    `Portal: ${roadmap.authority.portalUrl}`,
  ];
  for (const line of authLines) {
    const split = doc.splitTextToSize(line, maxTextWidth);
    ensureSpace(split.length * 13);
    doc.text(split, margin, y);
    y += split.length * 13 + 2;
  }
  y += 12;

  // Steps
  ensureSpace(40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('STEP-BY-STEP PROCEDURE', margin, y);
  y += 16;

  for (const step of roadmap.steps) {
    const doneMark = completedSteps.includes(step.stepNumber) ? '[DONE] ' : '';
    const head = `${doneMark}${String(step.stepNumber).padStart(2, '0')}. ${step.title} (${step.verificationStatus})`;
    const descLines = doc.splitTextToSize(step.description, maxTextWidth - 16);
    const metaLine = `Office/Portal: ${step.officeOrPortal}  |  Est. Time: ${step.estimatedTime}`;
    ensureSpace(34 + descLines.length * 13);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(doc.splitTextToSize(head, maxTextWidth), margin, y);
    y += 14;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);
    doc.text(descLines, margin + 12, y);
    y += descLines.length * 13 + 2;

    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(doc.splitTextToSize(metaLine, maxTextWidth - 16), margin + 12, y);
    y += 16;
  }
  y += 6;

  // Documents
  ensureSpace(40);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('REQUIRED DOCUMENTS CHECKLIST', margin, y);
  y += 16;

  for (const item of roadmap.documents) {
    const checked = checkedDocs.includes(item.id) ? '[X]' : '[ ]';
    const text = `${checked} ${item.name} (${item.mandatory ? 'Mandatory' : 'If applicable'} — ${item.verificationStatus})`;
    const split = doc.splitTextToSize(text, maxTextWidth);
    const detailsSplit = doc.splitTextToSize(item.details, maxTextWidth - 18);
    ensureSpace((split.length + detailsSplit.length) * 13 + 8);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(split, margin, y);
    y += split.length * 13;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    doc.text(detailsSplit, margin + 16, y);
    y += detailsSplit.length * 12 + 8;
  }

  // Citations
  ensureSpace(50);
  y += 6;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(5, 150, 105); // #059669
  doc.text('VERIFIED OFFICIAL STATUTES & SOURCES', margin, y);
  y += 16;

  for (const cite of roadmap.citations) {
    const citeLine = `• ${cite.sourceDatabase}: ${cite.actTitle} (${cite.sectionRef}) — ${cite.officialUrl}`;
    const split = doc.splitTextToSize(citeLine, maxTextWidth);
    ensureSpace(split.length * 13 + 6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(30, 41, 59);
    doc.text(split, margin, y);
    y += split.length * 13 + 4;
  }

  // Unavailable items
  if (roadmap.unavailableClaims.length > 0) {
    ensureSpace(45);
    y += 8;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(217, 119, 6);
    doc.text('UNAVAILABLE / UNVERIFIED LOCAL DETAILS', margin, y);
    y += 14;
    for (const u of roadmap.unavailableClaims) {
      const split = doc.splitTextToSize(`• ${u.topic}: ${u.reason}`, maxTextWidth);
      ensureSpace(split.length * 12 + 6);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      doc.text(split, margin, y);
      y += split.length * 12 + 4;
    }
  }

  // Emergency Helplines Footer
  ensureSpace(60);
  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('FREE LEGAL AID & EMERGENCY HELPLINES', margin, y);
  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  for (const aid of roadmap.legalAidContacts.slice(0, 6)) {
    const line = `• ${aid.name}: ${aid.phone} (${aid.coverage})`;
    ensureSpace(14);
    doc.text(line, margin, y);
    y += 13;
  }

  doc.save(`apna-wakeel-${roadmap.domain}-${Date.now()}.pdf`);
}
