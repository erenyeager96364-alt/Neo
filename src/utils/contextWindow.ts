import { NEO_MODELS, type Attachment, type Message, type NeoModelId } from '../types/chat';

export interface ContextWindowStats {
  modelId: NeoModelId;
  capacityTokens: number;
  capacityLabel: string;
  systemTokens: number;
  messageTokens: number;
  attachmentTokens: number;
  usedTokens: number;
  remainingTokens: number;
  percentUsed: number;
  messageCount: number;
}

const BASE_SYSTEM_TOKENS = 480;
const IMAGE_ESTIMATE_TOKENS = 258;
const BINARY_METADATA_TOKENS = 32;

function estimateTextTokens(text: string): number {
  const len = text.trim().length;
  if (len === 0) return 0;
  return Math.max(1, Math.ceil(len / 4));
}

function estimateAttachmentTokens(att: Attachment): number {
  if (att.type === 'image') return IMAGE_ESTIMATE_TOKENS;
  if (att.type === 'binary' || att.isBase64) return BINARY_METADATA_TOKENS;
  // Text and ASCII 3D models are capped at 24k chars on server
  const effectiveChars = Math.min(att.data.length, 24_000);
  return estimateTextTokens(att.data.slice(0, effectiveChars)) + 16;
}

export function calculateContextWindow(params: {
  model: NeoModelId;
  messages: Message[];
  draftText?: string;
  draftAttachments?: Attachment[];
  projectInstructions?: string;
  userName?: string;
}): ContextWindowStats {
  const modelMeta = NEO_MODELS.find((m) => m.id === params.model) ?? NEO_MODELS[0];
  const capacityTokens = modelMeta.contextWindowTokens;

  let systemTokens = BASE_SYSTEM_TOKENS;
  if (params.userName?.trim()) {
    systemTokens += estimateTextTokens(params.userName) + 18;
  }
  if (params.projectInstructions?.trim()) {
    systemTokens += estimateTextTokens(params.projectInstructions) + 12;
  }

  let messageTokens = 0;
  let attachmentTokens = 0;

  for (const msg of params.messages) {
    if (msg.error) continue;
    messageTokens += estimateTextTokens(msg.text) + 6;
    if (msg.attachments) {
      for (const att of msg.attachments) {
        attachmentTokens += estimateAttachmentTokens(att);
      }
    }
  }

  if (params.draftText?.trim()) {
    messageTokens += estimateTextTokens(params.draftText);
  }
  if (params.draftAttachments) {
    for (const att of params.draftAttachments) {
      attachmentTokens += estimateAttachmentTokens(att);
    }
  }

  const usedTokens = Math.min(
    capacityTokens,
    systemTokens + messageTokens + attachmentTokens
  );
  const remainingTokens = Math.max(0, capacityTokens - usedTokens);
  const percentUsed = Math.min(100, (usedTokens / capacityTokens) * 100);

  return {
    modelId: modelMeta.id,
    capacityTokens,
    capacityLabel: modelMeta.contextWindowLabel,
    systemTokens,
    messageTokens,
    attachmentTokens,
    usedTokens,
    remainingTokens,
    percentUsed,
    messageCount: params.messages.filter((m) => !m.error).length,
  };
}

export function formatTokenCount(tokens: number): string {
  if (tokens >= 1_000_000) return `${(tokens / 1_000_000).toFixed(tokens % 1_000_000 === 0 ? 0 : 1)}M`;
  if (tokens >= 10_000) return `${Math.round(tokens / 1000)}k`;
  if (tokens >= 1_000) return `${(tokens / 1000).toFixed(1)}k`;
  return String(tokens);
}
