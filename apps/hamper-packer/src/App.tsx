import { Navigate, Route, Routes } from 'react-router-dom';

import { AppShell } from '@x10/shared/runtime';

import { AboutPage } from './pages/AboutPage';
import { CataloguePage } from './pages/CataloguePage';
import { CostingSlipPage } from './pages/CostingSlipPage';
import { HomePage } from './pages/HomePage';
import { OrderCutoffPage } from './pages/OrderCutoffPage';
import { PackingBenchPage } from './pages/PackingBenchPage';
import { SwapShelfPage } from './pages/SwapShelfPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<AppShell immersive><HomePage /></AppShell>} />
      <Route path="/bench" element={<AppShell><PackingBenchPage /></AppShell>} />
      <Route path="/catalogue" element={<AppShell><CataloguePage /></AppShell>} />
      <Route path="/slip" element={<AppShell><CostingSlipPage /></AppShell>} />
      <Route path="/swaps" element={<AppShell><SwapShelfPage /></AppShell>} />
      <Route path="/cutoff" element={<AppShell><OrderCutoffPage /></AppShell>} />
      <Route path="/about" element={<AppShell><AboutPage /></AppShell>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
