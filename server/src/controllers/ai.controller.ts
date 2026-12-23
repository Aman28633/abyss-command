import { Request, Response, NextFunction } from 'express';
import { AppError } from '../middleware/errorHandler';
import { generateNavigatorResponse, getAiProviderStatus } from '../services/llmProvider.service';
import {
  cancelPendingAction,
  confirmPendingAction,
  executeAiTool,
} from '../services/aiTools.service';
import { AiToolName } from '../validators/ai.validator';

export function getStatus(_req: Request, res: Response): void {
  res.status(200).json({
    success: true,
    data: getAiProviderStatus(),
  });
}

export async function chat(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Unauthorized', 'UNAUTHORIZED');
    }

    const { message, history } = req.body;
    const response = await generateNavigatorResponse(message, history ?? [], req.user);

    // Support SSE streaming when client requests text/event-stream
    if (req.headers.accept?.includes('text/event-stream')) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.flushHeaders?.();

      const chunks = response.reply.match(/[\s\S]{1,40}/g) ?? [response.reply];
      for (const chunk of chunks) {
        res.write(`event: delta\ndata: ${JSON.stringify({ text: chunk })}\n\n`);
      }

      res.write(
        `event: done\ndata: ${JSON.stringify({
          provider: response.provider,
          model: response.model,
          configured: response.configured,
          toolsUsed: response.toolsUsed,
          equipmentRefs: response.equipmentRefs,
          pendingActions: response.pendingActions,
        })}\n\n`
      );
      res.end();
      return;
    }

    res.status(200).json({ success: true, data: response });
  } catch (error) {
    next(error);
  }
}

export async function runTool(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Unauthorized', 'UNAUTHORIZED');
    }
    const toolName = req.params.toolName as AiToolName;
    const result = await executeAiTool(toolName, req.body ?? {}, req.user);
    res.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
}

export async function confirmAction(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError(401, 'Unauthorized', 'UNAUTHORIZED');
    }
    const data = await confirmPendingAction(req.params.actionId, req.user);
    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
}

export function cancelAction(req: Request, res: Response, next: NextFunction): void {
  try {
    if (!req.user) {
      throw new AppError(401, 'Unauthorized', 'UNAUTHORIZED');
    }
    const action = cancelPendingAction(req.params.actionId, req.user);
    res.status(200).json({ success: true, data: { action } });
  } catch (error) {
    next(error);
  }
}
