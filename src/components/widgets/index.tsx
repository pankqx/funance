import type { ComponentType } from 'react';
import type { WidgetName } from '../../content/types';
import { CompoundWidget, CostsWidget, EmergencyFundWidget, InflationWidget, PeCalcWidget, SipVsLumpWidget } from './money';
import { CandleWidget, ChartDemoWidget, OrderBookWidget, PatternGalleryWidget } from './charts';
import { BiasCheckWidget, ExpectancyWidget, LeverageWidget, LossRecoveryWidget, PayoffWidget, PositionSizeWidget } from './risk';
import { HalvingWidget, HashWidget, MiningWidget } from './cryptoWidgets';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const WIDGETS: Record<WidgetName, ComponentType<any>> = {
  compound: CompoundWidget,
  inflation: InflationWidget,
  'sip-vs-lump': SipVsLumpWidget,
  'emergency-fund': EmergencyFundWidget,
  costs: CostsWidget,
  'pe-calc': PeCalcWidget,
  candle: CandleWidget,
  'chart-demo': ChartDemoWidget,
  'pattern-gallery': PatternGalleryWidget,
  orderbook: OrderBookWidget,
  'position-size': PositionSizeWidget,
  'loss-recovery': LossRecoveryWidget,
  expectancy: ExpectancyWidget,
  leverage: LeverageWidget,
  payoff: PayoffWidget,
  'bias-check': BiasCheckWidget,
  hash: HashWidget,
  mining: MiningWidget,
  halving: HalvingWidget,
};
