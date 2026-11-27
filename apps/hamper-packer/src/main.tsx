import {
  ArrowLeftRight,
  CalendarClock,
  Info,
  Package,
  ReceiptText,
  ShoppingBasket,
  Store,
} from 'lucide-react';

import { mountApp } from '@x10/shared/runtime';

import { App } from './App';
import { config } from './app.config';
import './index.css';

const icons = {
  '/': <ShoppingBasket className="h-4 w-4" />,
  '/bench': <Package className="h-4 w-4" />,
  '/catalogue': <Store className="h-4 w-4" />,
  '/slip': <ReceiptText className="h-4 w-4" />,
  '/swaps': <ArrowLeftRight className="h-4 w-4" />,
  '/cutoff': <CalendarClock className="h-4 w-4" />,
  '/about': <Info className="h-4 w-4" />,
} as const;

const nav = config.nav.map((item) => ({
  ...item,
  icon: icons[item.to as keyof typeof icons],
}));

mountApp({ ...config, nav }, <App />);
