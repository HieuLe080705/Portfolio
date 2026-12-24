// Featured projects (order = reel order). `id` links to the full write-up in data/projects.json and names its video in public/loop. `see` describes that video
export const FEATURED = [
  { id: 'fpt-company-valuation', fig: 'VND200k', note: 'Target for FPT, against a VND150,000 close. Rated Buy.', mark: '80.5 / 100', w: 660, cls: 'g',
    see: 'Animated chart: a line climbs from the VND150,000 price to the VND200,000 target.' },
  { id: 'olam-agri-acquisition', fig: '25.06%', note: 'IRR on a cross-border flour mill. Verdict: proceed.', mark: '84 / 100', w: 760,
    see: 'Animated dial: the needle moves from a 7.13% cost of capital to a 25.06% internal rate of return.' },
  { id: 'government-bond-trading', fig: 'AUD2m', note: 'Less upfront than two other portfolios built for the same liability.', mark: '74 / 90, team', w: 560, cls: 'k',
    see: 'Animated stacks for three bond portfolios. The high-yield stack ends about AUD2m lower.' },
  { id: 'equity-portfolio-management', fig: '+1.93', note: 'Points ahead of the benchmark in a rising market. +1.34 in a falling one.', mark: '79.25 / 100, team', w: 640,
    see: 'Animated bars: portfolio +2.34% against benchmark +0.41%, then -3.28% against -4.62%.' },
  { id: 'us-equity-risk-management', fig: '4.21%', note: 'One-day 99% Value at Risk on five US stocks, hedged with futures.', mark: '82 / 100', w: 620,
    see: 'Animated simulation: many loss paths fan out and the worst 1% cross a line at -4.21%.' },
  { id: 'xau-usd-forecasting', fig: '94.6', note: 'My highest mark, for a 24-month gold forecast in R.', mark: '94.6 / 100', w: 600, cls: 'g',
    see: 'Animated spiral of monthly gold prices, one turn per year, ending in a forecast of USD 4,044.' },
  { id: 'quantvn', fig: '1.45', note: 'Sharpe ratio of my VN30 bot in Python. Out of sample, after fees.', mark: '20% scholarship', w: 640, cls: 'k',
    see: 'Animated candles in a simulated market, with the 20-bar channel and the trades of the bot.' },
];
export const MORE = [
  { id: 'governance-economic-growth', text: 'Four regression models on 224 observations. The preferred one explains 88.8% of the variation in GDP per capita.', mark: 'Econometrics, 79%' },
  { id: 'gamified-trading-apps', text: 'Why young investors overtrade, and a pre-trade snapshot designed to slow them down.', mark: 'Behavioural Economics, 80 / 100, team' },
  { id: 'kale-beverages', text: 'Game theory for a small drinks brand facing a sugar tax and a much larger rival.', mark: 'Strategic Games, 82%, team' },
  { id: 'antibiotic-dispensing-vietnam', text: 'A prompt that asks pharmacists to justify antibiotics sold without a prescription.', mark: 'Behavioural Economics, 79 / 100' },
  { flat: 1, title: 'Supersports client pitch', text: 'Sized Vietnam\'s sportswear market with TAM-SAM-SOM across five shortlisted brands, then built the cost budget behind the team\'s pick: Lululemon.', mark: 'RMIT Business Graduate Folio, December 2026' },
];
export const PRINCIPLES = [
  ['Set the standard', 'I define the purpose, expected outcome and standard before starting. Clear priorities help everyone move with confidence.'],
  ['Speak early', 'I raise risks, uncertainty and disagreement early and respectfully, while there is still time to respond.'],
  ['Listen, then decide', 'I hear the relevant perspectives, weigh the evidence, then make and explain a clear decision.'],
  ['Own the next move', 'I turn decisions into actions, ownership and timing. When responsibility is mine, I follow through.'],
  ['Adapt the route', 'When circumstances change, I reset the plan, tell people the new route and protect the outcome.'],
  ['No one left behind', 'I make sure people understand the decision, know what they own and have the support to move.'],
];
