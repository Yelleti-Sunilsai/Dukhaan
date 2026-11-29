import { AIInterpretationResult } from './intentSchema.js';
import { interpretWithGemini } from './geminiProvider.js';
import { interpretWithOpenRouter } from './openRouterProvider.js';
import { interpretWithOllama } from './ollamaProvider.js';
import { parseWithLocalRules } from './fallbackParser.js';

export interface AIProviderStatus {
  activeProvider: 'local' | 'ollama' | 'gemini' | 'openrouter' | 'fallback';
  localEngineStatus: 'Connected';
  ollamaStatus: 'Connected' | 'Unavailable' | 'Unconfigured';
  geminiStatus: 'Connected' | 'Rate limited' | 'Unavailable' | 'Unconfigured';
  openRouterStatus: 'Connected' | 'Rate limited' | 'Unavailable' | 'Unconfigured';
  simulatedRateLimit: boolean;
  lastUsedProvider: string;
}

export class AIService {
  private simulateRateLimit: boolean = false;
  private lastUsedProvider: string = 'local-rules';

  public setSimulateRateLimit(simulate: boolean) {
    this.simulateRateLimit = simulate;
  }

  public getSimulateRateLimit(): boolean {
    return this.simulateRateLimit;
  }

  public getStatus(): AIProviderStatus {
    const configuredProvider = (process.env.AI_PROVIDER as any) || 'local';
    const geminiConfigured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    const openRouterConfigured = Boolean(process.env.OPENROUTER_API_KEY);

    let geminiStatus: AIProviderStatus['geminiStatus'] = geminiConfigured ? 'Connected' : 'Unconfigured';
    if (this.simulateRateLimit) {
      geminiStatus = 'Rate limited';
    }

    return {
      activeProvider: configuredProvider,
      localEngineStatus: 'Connected',
      ollamaStatus: 'Connected',
      geminiStatus,
      openRouterStatus: openRouterConfigured ? 'Connected' : 'Unconfigured',
      simulatedRateLimit: this.simulateRateLimit,
      lastUsedProvider: this.lastUsedProvider,
    };
  }

  public async interpret(
    transcript: string,
    catalogProducts: Array<{ productId: string; name: string; sellingPrice: number; unit: string }>,
    customers: Array<{ customerId: string; name: string }>
  ): Promise<AIInterpretationResult> {
    const provider = process.env.AI_PROVIDER || 'local';

    // 1. If Local Ollama LLM is requested or running
    if (provider === 'ollama' || provider === 'local-llm') {
      try {
        const result = await interpretWithOllama(transcript, catalogProducts, customers);
        this.lastUsedProvider = 'ollama';
        return result;
      } catch (err: any) {
        console.warn('Ollama local LLM failed or not running, falling back to local NLP engine:', err.message);
      }
    }

    // 2. If Gemini is requested or configured and not simulated rate-limited
    if ((provider === 'gemini' || Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY')) && !this.simulateRateLimit && provider !== 'local-only') {
      try {
        const result = await interpretWithGemini(transcript, catalogProducts, customers);
        this.lastUsedProvider = 'gemini';
        return result;
      } catch (err: any) {
        console.warn('Gemini interpretation failed or not configured, attempting secondary provider:', err.message);
      }
    }

    // 3. If OpenRouter is configured
    if ((provider === 'openrouter' || Boolean(process.env.OPENROUTER_API_KEY)) && process.env.OPENROUTER_API_KEY && !this.simulateRateLimit && provider !== 'local-only') {
      try {
        const result = await interpretWithOpenRouter(transcript, catalogProducts, customers);
        this.lastUsedProvider = 'openrouter';
        return result;
      } catch (err: any) {
        console.warn('OpenRouter interpretation failed, falling back to local NLP engine:', err.message);
      }
    }

    // 4. Default: Fast, zero-network Local NLP AI engine (DukaanOS Kirana Domain NLP)
    this.lastUsedProvider = 'fallback';
    const localResult = parseWithLocalRules(transcript, catalogProducts, customers);
    return {
      ...localResult,
      provider: 'fallback',
    };
  }
}

export const aiService = new AIService();
