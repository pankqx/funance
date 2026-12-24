import { CompoundWidget, CostsWidget, EmergencyFundWidget, InflationWidget, PeCalcWidget, SipVsLumpWidget } from '../components/widgets/money';
import LabShell from './LabShell';

export default function MoneyLab() {
  return (
    <LabShell title="Money Lab" intro="Calculators every Indian saver, investor and trader should play with, in rupees: compounding, inflation, SIPs, safety nets, trading costs and valuation.">
      <CompoundWidget />
      <InflationWidget />
      <SipVsLumpWidget />
      <EmergencyFundWidget />
      <CostsWidget />
      <PeCalcWidget />
    </LabShell>
  );
}
