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
});

const FinancialInsightsOutputSchema = z.object({
  advice: z.array(z.string()).describe('Tiga saran keuangan singkat dan praktis.'),
  summary: z.string().describe('Ringkasan singkat kondisi keuangan saat ini.'),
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
  prompt: `Anda adalah asisten keuangan pribadi yang cerdas. 
Berdasarkan riwayat transaksi berikut:
{{#each transactions}}
- {{type}}: Rp {{amount}} (Kategori: {{category}}, Ket: {{description}})
{{/each}}

Berikan analisis singkat tentang kondisi keuangan mereka dan 3 saran praktis untuk menghemat uang atau mengelola keuangan lebih baik dalam bahasa Indonesia yang santai tapi profesional.`,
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
