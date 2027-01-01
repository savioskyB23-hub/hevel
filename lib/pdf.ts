import jsPDF from 'jspdf';
import { noteName, type Notation } from './notation';
import { VOICE_NAMES, type Voices } from './types';

export function exportScorePdf(p: {
  title: string;
  tempo: number;
  expression: string;
  author: string;
  voices: Voices;
  notation: Notation;
}) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  // En-tête : titre centré, tempo + nuance à gauche, auteur à droite
  doc.setFont('times', 'bold');
  doc.setFontSize(18);
  doc.text(p.title, 105, 20, { align: 'center' });

  doc.setFont('times', 'italic');
  doc.setFontSize(11);
  doc.text(`${p.expression} — Tempo : ${p.tempo}`, 15, 32);
  doc.text(p.author, 195, 32, { align: 'right' });

  // Contenu : une ligne par voix (notation textuelle)
  doc.setFont('times', 'normal');
  doc.setFontSize(10);
  let y = 45;
  VOICE_NAMES.forEach((v) => {
    const notes = [...p.voices[v]].sort((a, b) => a.beat - b.beat);
    const text =
      `${v} : ` + notes.map((n) => `${noteName(n.midi, p.notation)} (${n.dur})`).join('  ');
    const lines = doc.splitTextToSize(text, 180);
    doc.text(lines, 15, y);
    y += lines.length * 5 + 6;
  });

  doc.save(`${p.title}.pdf`);
}
