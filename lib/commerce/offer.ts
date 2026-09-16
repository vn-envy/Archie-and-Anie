/** Public offer copy. Dodo is configured separately; this does not enable charging. */
export const offer = {
  currency: 'USD',
  introductoryCents: 199,
  regularCents: 299,
  provider: 'Dodo Payments',
  checkoutStatus: 'not-connected',
  name: 'Architecture asset set',
  description: 'One generated architecture with SVG, PNG and self-contained animated HTML exports.',
} as const;
export const dollars = (cents:number) => `$${(cents/100).toFixed(2)}`;
