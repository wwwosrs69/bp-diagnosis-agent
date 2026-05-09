import express, { Router } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import type { AnalysisMode } from '../shared/analysis';
import { serverConfig } from './config';
import { normalizeUnderstandingResult } from './agent/scoring';
import { renderReport, runAnalysis, runFollowUp, runUnderstanding } from './agent/service';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '..', 'dist');

class RequestError extends Error {
  readonly statusCode = 400;
}

function expectBodyString(value: unknown, message: string) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new RequestError(message);
  }
  return value.trim();
}

function expectMode(value: unknown): AnalysisMode {
  if (value === 'competition' || value === 'investment') {
    return value;
  }
  throw new RequestError('缺少分析模式');
}

function expectUnderstanding(value: unknown) {
  try {
    return normalizeUnderstandingResult(value);
  } catch (error) {
    const detail = error instanceof Error ? error.message : '格式错误';
    throw new RequestError(`缺少或无法识别理解确认结果: ${detail}`);
  }
}

function routeError(error: unknown, fallback: string) {
  const statusCode = error instanceof RequestError ? error.statusCode : 500;
  const message = error instanceof Error ? error.message : fallback;
  return { statusCode, message };
}

function createApiRouter() {
  const router = Router();

  router.post('/understand', async (req, res) => {
    try {
      const sourceText = expectBodyString(req.body?.sourceText, '缺少文档内容');

      const result = await runUnderstanding({
        sourceText,
      });

      res.json({
        understanding: result.understanding,
        sourceWindow: result.sourceWindow,
        generatedAt: new Date().toISOString(),
      });
    } catch (error) {
      const { statusCode, message } = routeError(error, '理解确认失败');
      res.status(statusCode).json({ error: message });
    }
  });

  router.post('/analyze', async (req, res) => {
    try {
      const sourceText = expectBodyString(req.body?.sourceText, '缺少文档内容');
      const fileName = expectBodyString(req.body?.fileName, '缺少文件名');
      const mode = expectMode(req.body?.mode);
      const understanding = expectUnderstanding(req.body?.understanding);

      const result = await runAnalysis({
        fileName,
        mode,
        sourceText,
        understanding,
      });

      res.json({
        sessionId: result.sessionId,
        analysis: result.analysis,
        sourceWindow: result.sourceWindow,
        generatedAt: new Date().toISOString(),
      });
    } catch (error) {
      const { statusCode, message } = routeError(error, '分析失败');
      res.status(statusCode).json({ error: message });
    }
  });

  router.post('/ask', async (req, res) => {
    try {
      const question = expectBodyString(req.body?.question, '缺少追问问题');
      const sessionId = expectBodyString(req.body?.sessionId, '缺少会话 ID');

      const result = await runFollowUp({
        sessionId,
        question,
      });

      res.json(result);
    } catch (error) {
      const { statusCode, message } = routeError(error, '追问失败');
      res.status(statusCode).json({ error: message });
    }
  });

  router.post('/report', (req, res) => {
    try {
      const fileName = expectBodyString(req.body?.fileName, '缺少文件名');
      const sessionId = expectBodyString(req.body?.sessionId, '缺少会话 ID');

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
      const { statusCode, message } = routeError(error, '报告导出失败');
      res.status(statusCode).json({ error: message });
    }
  });

  return router;
}

const app = express();
app.use(express.json({ limit: '4mb' }));
app.use('/api', createApiRouter());

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(distDir));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(serverConfig.port, () => {
  console.log(`BP agent listening on http://localhost:${serverConfig.port}`);
});
