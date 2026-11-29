import { AIInterpretationResult } from './intentSchema.js';
import { interpretWithOpenRouter } from './openRouterProvider.js';
import { interpretWithOllama } from './ollamaProvider.js';
import { parseWithLocalRules } from './fallbackParser.js';

export interface AIProviderStatus {
  activeProvider: 'openrouter' | 'local' | 'ollama' | 'fallback';
  localEngineStatus: 'Connected';
  ollamaStatus: 'Connected' | 'Unavailable' | 'Unconfigured';
  openRouterStatus: 'Connected' | 'Rate limited' | 'Unavailable' | 'Unconfigured';
  simulatedRateLimit: boolean;
  lastUsedProvider: string;
}

export class AIService {
  private simulateRateLimit: boolean = false;
  private lastUsedProvider: string = 'openrouter';

  public setSimulateRateLimit(simulate: boolean) {
    this.simulateRateLimit = simulate;
  }

  public getSimulateRateLimit(): boolean {
    return this.simulateRateLimit;
  }

  public getStatus(): AIProviderStatus {
    const configuredProvider = (process.env.AI_PROVIDER as any) || (process.env.OPENROUTER_API_KEY ? 'openrouter' : 'local');
    const openRouterConfigured = Boolean(process.env.OPENROUTER_API_KEY);

    let openRouterStatus: AIProviderStatus['openRouterStatus'] = openRouterConfigured ? 'Connected' : 'Unconfigured';
    if (this.simulateRateLimit) {
      openRouterStatus = 'Rate limited';
    }

    return {
      activeProvider: configuredProvider,
      localEngineStatus: 'Connected',
      ollamaStatus: 'Connected',
      openRouterStatus,
      simulatedRateLimit: this.simulateRateLimit,
      lastUsedProvider: this.lastUsedProvider,
    };
  }

  public async interpret(
    transcript: string,
    catalogProducts: Array<{ productId: string; name: string; sellingPrice: number; unit: string }>,
    customers: Array<{ customerId: string; name: string }>
  ): Promise<AIInterpretationResult> {
    const provider = process.env.AI_PROVIDER || (process.env.OPENROUTER_API_KEY ? 'openrouter' : 'local');

    // 1. Primary: OpenRouter AI API
    if ((provider === 'openrouter' || Boolean(process.env.OPENROUTER_API_KEY)) && process.env.OPENROUTER_API_KEY && !this.simulateRateLimit && provider !== 'local-only') {
      try {
        const result = await interpretWithOpenRouter(transcript, catalogProducts, customers);
        this.lastUsedProvider = 'openrouter';
        return result;
      } catch (err: any) {
        console.warn('OpenRouter interpretation failed or rate limited, falling back to local engine:', err.message);
      }
    }

    // 2. Local Ollama LLM (if configured)
    if (provider === 'ollama' || provider === 'local-llm') {
      try {
        const result = await interpretWithOllama(transcript, catalogProducts, customers);
        this.lastUsedProvider = 'ollama';
        return result;
      } catch (err: any) {
        console.warn('Ollama local LLM failed or not running, falling back to local NLP engine:', err.message);
      }
    }

    // 3. Fallback: Fast, zero-network Local NLP AI engine (DukaanOS Kirana Domain NLP)
    this.lastUsedProvider = 'fallback';
    const localResult = parseWithLocalRules(transcript, catalogProducts, customers);
    return {
      ...localResult,
      provider: 'fallback',
    };
  }
}

export const aiService = new AIService();
