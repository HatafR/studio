
'use server';
/**
 * @fileOverview Flow AI untuk memberikan saran keuangan berdasarkan riwayat transaksi.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const FinancialInsightsInputSchema = z.object({
  transactions: z.array(z.object({
    type: z.string(),
    amount: z.number(),
    category: z.string(),
    description: z.string(),
  })),
  language: z.string().default('Indonesian'),
});

const FinancialInsightsOutputSchema = z.object({
  advice: z.array(z.string()).describe('Three short and practical financial tips.'),
  summary: z.string().describe('Short summary of the current financial condition.'),
});

export type FinancialInsightsInput = z.infer<typeof FinancialInsightsInputSchema>;
export type FinancialInsightsOutput = z.infer<typeof FinancialInsightsOutputSchema>;

export async function getFinancialInsights(input: FinancialInsightsInput): Promise<FinancialInsightsOutput> {
  return financialInsightsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'financialInsightsPrompt',
  input: { schema: FinancialInsightsInputSchema },
  output: { schema: FinancialInsightsOutputSchema },
  prompt: `You are a smart personal financial assistant.
Based on the following transaction history:
{{#each transactions}}
- {{type}}: Rp {{amount}} (Category: {{category}}, Desc: {{description}})
{{/each}}

Provide a brief analysis of their financial condition and 3 practical tips to save money or manage finances better.
Respond in {{{language}}}. Use a casual but professional tone.`,
});

const financialInsightsFlow = ai.defineFlow(
  {
    name: 'financialInsightsFlow',
    inputSchema: FinancialInsightsInputSchema,
    outputSchema: FinancialInsightsOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);
