/** DeepSeek flash pricing, kept only to reprice the 27 September provider experiment. Production
 *  runs on GPT-6 Luna (lib/architecture/luna.ts). */
/** deepseek-flash list price per 1M tokens, the same for text and vision. Peak is 01:00-04:00 and 06:00-10:00 UTC, Mon-Fri. */
export const DEEPSEEK_PRICING = {offPeak: {input: 0.15, cached: 0.003, output: 0.60}, peak: {input: 0.30, cached: 0.006, output: 1.20}, peak_rate: {input: 0.30, output: 1.20, per: 1_000_000}, per: 1_000_000, verified: '2026-09-25', url: 'https://api-docs.deepseek.com/quick_start/pricing'};

export function deepseekRate(now = new Date()) {
 const day = now.getUTCDay(), hour = now.getUTCHours();
 const peak = day >= 1 && day <= 5 && ((hour >= 1 && hour < 4) || (hour >= 6 && hour < 10));
 return peak ? DEEPSEEK_PRICING.peak : DEEPSEEK_PRICING.offPeak;
}
export function deepseekCost(input: number, cached: number, output: number, now = new Date()) {
 const rate = deepseekRate(now);
 return ((input - cached) * rate.input + cached * rate.cached + output * rate.output) / DEEPSEEK_PRICING.per;
}
