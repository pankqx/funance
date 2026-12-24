import { ExpectancyWidget, LeverageWidget, LossRecoveryWidget, PositionSizeWidget } from '../components/widgets/risk';
import LabShell from './LabShell';

export default function RiskLab() {
  return (
    <LabShell title="Risk Lab" intro="The tools that keep traders alive: size every trade from its stop, see what a thousand traders with the same rules experience, and feel the maths of losses and leverage.">
      <PositionSizeWidget />
      <ExpectancyWidget />
      <LossRecoveryWidget />
      <LeverageWidget />
    </LabShell>
  );
}
