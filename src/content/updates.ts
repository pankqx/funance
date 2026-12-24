// Dated log of rule and fact changes reflected in the curriculum.
// Add a line here (newest first) whenever a lesson is updated for a new rule.
export const UPDATES: { date: string; title: string; detail: string; lessons: string[] }[] = [
  { date: '2026-12-24', title: 'Curriculum facts re-checked', detail: 'Tax rates, STT, crypto rules, SEBI F&O measures and SEBI\'s education data rules checked for the launch of Ticklore.', lessons: [] },
  { date: '2026-11', title: 'SEBI F&O study for FY26 reported', detail: 'Reported figures show close to 88% of individual F&O traders lost money in FY26, with lower participation than FY25.', lessons: ['mi-why-lose'] },
  { date: '2026-07-01', title: 'Uniform 30-day lag on price data for education', detail: 'SEBI\'s circular of 8 May 2026 set a single 30-day delay for market price data used in educational material, replacing the earlier one-day and three-month rules.', lessons: ['t-data-tools'] },
  { date: '2026-04-01', title: 'Higher STT on futures and options', detail: 'Budget 2026 raised STT on futures to 0.05% and on options to 0.15% of premium (sale) and 0.15% of intrinsic value (exercise).', lessons: ['m-costs-taxes', 'd-rules-risks'] },
  { date: '2026-02-01', title: 'Budget 2026: crypto tax unchanged', detail: 'The 30% tax on VDA gains and 1% TDS stayed the same; penalties for non-compliant reporting were added.', lessons: ['cr-india-rules'] },
  { date: '2025-07', title: 'SEBI F&O study for FY25', detail: 'About 91% of individual F&O traders lost money in FY25.', lessons: ['mi-why-lose'] },
  { date: '2025-02', title: 'SEBI retail algo framework', detail: 'Framework for retail algorithmic trading through broker APIs, later phased in.', lessons: ['t-algo'] },
  { date: '2024-11-20', title: 'SEBI index F&O measures begin', detail: 'Larger contract sizes, one weekly expiry per exchange, upfront premium, higher expiry-day margins.', lessons: ['d-rules-risks'] },
  { date: '2024-07-23', title: 'New capital-gains rates', detail: 'STCG on listed equity 20%; LTCG 12.5% above ₹1.25 lakh a year.', lessons: ['m-costs-taxes'] },
  { date: '2024-04', title: 'Bitcoin halving', detail: 'Block reward cut from 6.25 to 3.125 BTC.', lessons: ['cr-mining'] },
];
