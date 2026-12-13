// @ts-check
/**
 * studentSessionReport.js — Relatorio de Sessao / Progresso do Aluno (.sayrpack)
 * (Sayr MicroLab v1.1.0).
 */

/**
 * Monta um pacote .sayrpack de relatorio de estudo (schema sayrpack/v1, kind: 'student-report').
 * @param {{
 *   studentName?: string,
 *   systemLabel: string,
 *   temperamentId: string,
 *   rootPc: number,
 *   a4Hz: number,
 *   timbre: string,
 *   earStats: { total: number, correctCount: number, streak: number, bestStreak: number, accuracyPct: number },
 *   micCapturedCount: number,
 *   customBanksCount: number
 * }} cfg
 */
export function buildStudentSessionReport(cfg) {
  const cleanStudent = String(cfg?.studentName || 'Student').trim().slice(0, 60) || 'Student';
  const s = cfg?.earStats || { total: 0, correctCount: 0, streak: 0, bestStreak: 0, accuracyPct: 0 };

  return {
    schema: 'sayrpack/v1',
    kind: 'student-report',
    appId: 'microlab',
    createdAt: new Date().toISOString().slice(0, 10),
    student: cleanStudent,
    summary: {
      systemLabel: String(cfg?.systemLabel || '').slice(0, 80),
      temperamentId: String(cfg?.temperamentId || 'meantone_quarter'),
      rootPc: Number(cfg?.rootPc ?? 0),
      a4Hz: Number(cfg?.a4Hz ?? 440),
      timbre: String(cfg?.timbre || 'grand_piano'),
      earTrainer: {
        total: Number(s.total || 0),
        correctCount: Number(s.correctCount || 0),
        accuracyPct: Number(s.accuracyPct || 0),
        streak: Number(s.streak || 0),
        bestStreak: Number(s.bestStreak || 0)
      },
      micCapturedSamples: Number(cfg?.micCapturedCount || 0),
      customBanksCount: Number(cfg?.customBanksCount || 0)
    }
  };
}
