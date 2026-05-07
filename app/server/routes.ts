import { Router } from 'express';
import type { AnalysisMode } from '../shared/analysis';
import { renderReport, runAnalysis, runFollowUp } from './agent/service';

export function createApiRouter() {
  const router = Router();

  router.post('/analyze', async (req, res) => {
    try {
      const sourceText = String(req.body?.sourceText || '').trim();
      const fileName = String(req.body?.fileName || '未命名文件');
      const mode: AnalysisMode = req.body?.mode === 'investment' ? 'investment' : 'competition';

      if (!sourceText) {
        return res.status(400).json({ error: '缺少文档内容' });
      }

      const result = await runAnalysis({
        fileName,
        mode,
        sourceText,
      });

      res.json({
        sessionId: result.sessionId,
        analysis: result.analysis,
        sourceWindow: result.sourceWindow,
        generatedAt: new Date().toISOString(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : '分析失败';
      res.status(500).json({ error: message });
    }
  });

  router.post('/ask', async (req, res) => {
    try {
      const question = String(req.body?.question || '').trim();
      const sessionId = String(req.body?.sessionId || '').trim();

      if (!question || !sessionId) {
        return res.status(400).json({ error: '缺少追问所需信息' });
      }

      const result = await runFollowUp({
        sessionId,
        question,
      });

      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : '追问失败';
      res.status(500).json({ error: message });
    }
  });

  router.post('/report', (req, res) => {
    try {
      const fileName = String(req.body?.fileName || 'bp-report.md');
      const sessionId = String(req.body?.sessionId || '').trim();

      if (!sessionId) {
        return res.status(400).json({ error: '缺少报告生成数据' });
      }

      const markdown = renderReport({
        sessionId,
        fileName,
      });

      res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${encodeURIComponent(fileName.replace(/\.[^.]+$/, ''))}-report.md"`,
      );
      res.send(markdown);
    } catch (error) {
      const message = error instanceof Error ? error.message : '报告导出失败';
      res.status(500).json({ error: message });
    }
  });

  return router;
}
