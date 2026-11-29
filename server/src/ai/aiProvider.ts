import { AIInterpretationResult } from './intentSchema.js';
import { interpretWithGemini } from './geminiProvider.js';
import { interpretWithOpenRouter } from './openRouterProvider.js';
import { parseWithLocalRules } from './fallbackParser.js';

export interface AIProviderStatus {
  activeProvider: 'gemini' | 'openrouter' | 'fallback';
  geminiStatus: 'Connected' | 'Rate limited' | 'Unavailable' | 'Unconfigured';
  openRouterStatus: 'Connected' | 'Rate limited' | 'Unavailable' | 'Unconfigured';
  fallbackStatus: 'Connected';
  simulatedRateLimit: boolean;
  lastUsedProvider: string;
}

export class AIService {
  private simulateRateLimit: boolean = false;
  private lastUsedProvider: string = 'fallback';

  public setSimulateRateLimit(simulate: boolean) {
    this.simulateRateLimit = simulate;
  }

  public getSimulateRateLimit(): boolean {
    return this.simulateRateLimit;
  }

  public getStatus(): AIProviderStatus {
    const geminiConfigured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    const openRouterConfigured = Boolean(process.env.OPENROUTER_API_KEY);

    let geminiStatus: AIProviderStatus['geminiStatus'] = geminiConfigured ? 'Connected' : 'Unconfigured';
    if (this.simulateRateLimit) {
      geminiStatus = 'Rate limited';
    }

    return {
      activeProvider: (process.env.AI_PROVIDER as any) || (geminiConfigured && !this.simulateRateLimit ? 'gemini' : 'fallback'),
      geminiStatus,
      openRouterStatus: openRouterConfigured ? 'Connected' : 'Unconfigured',
      fallbackStatus: 'Connected',
      simulatedRateLimit: this.simulateRateLimit,
      lastUsedProvider: this.lastUsedProvider,
    };
  }

  public async interpret(
    transcript: string,
    catalogProducts: Array<{ productId: string; name: string; sellingPrice: number; unit: string }>,
    customers: Array<{ customerId: string; name: string }>
  ): Promise<AIInterpretationResult> {
    const preferredProvider = process.env.AI_PROVIDER || 'gemini';

    // 1. Try Gemini if configured and not rate-limited
    if (preferredProvider === 'gemini' && !this.simulateRateLimit) {
      try {
        const result = await interpretWithGemini(transcript, catalogProducts, customers);
        this.lastUsedProvider = 'gemini';
        return result;
      } catch (err: any) {
        console.warn('Gemini interpretation failed or not configured, attempting secondary provider:', err.message);
      }
    }

    // 2. Try OpenRouter if configured
    if (process.env.OPENROUTER_API_KEY && !this.simulateRateLimit) {
      try {
        const result = await interpretWithOpenRouter(transcript, catalogProducts, customers);
        this.lastUsedProvider = 'openrouter';
        return result;
      } catch (err: any) {
        console.warn('OpenRouter interpretation failed, falling back to local rule-based engine:', err.message);
      }
    }

    // 3. Robust local rule-based intent parser fallback
    this.lastUsedProvider = 'fallback';
    const fallbackResult = parseWithLocalRules(transcript, catalogProducts, customers);
    return fallbackResult;
  }
}

export const aiService = new AIService();
