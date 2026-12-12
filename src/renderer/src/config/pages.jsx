// src/renderer/src/config/pages.jsx
import Dashboard from '../pages/Dashboard'
import PurchaseForm from '../pages/Purchase/PurchaseForm'
import SystemSettings from '../pages/settings/SystemSettings'
import DailySheet from '../pages/DailySheet'

import { LayoutDashboard, ShoppingBag, Store, Receipt, Sheet, Settings as SettingsIcon } from 'lucide-react'

// The "id" values are also used for user permissions (models/User.js)
export const PAGES = [
  {
    id: 'dashboard',
    path: '/',
    component: <Dashboard kind="buy" />,
    icon: LayoutDashboard,
    title: 'کڕینەکان',
    showInSidebar: true
  },
  {
    id: 'new-purchase',
    path: '/new-purchase',
    component: <PurchaseForm kind="buy" />,
    icon: ShoppingBag,
    title: 'کڕینی زێر / زیو',
    showInSidebar: true
  },
  {
    id: 'sales',
    path: '/sales',
    component: <Dashboard kind="sell" />,
    icon: Receipt,
    title: 'فرۆشتنەکان',
    showInSidebar: true
  },
  {
    id: 'new-sale',
    path: '/new-sale',
    component: <PurchaseForm kind="sell" />,
    icon: Store,
    title: 'فرۆشتنی زێر / زیو',
    showInSidebar: true
  },
  {
    id: 'daily-sheet',
    path: '/daily',
    component: <DailySheet />,
    icon: Sheet,
    title: 'پەڕەی ڕۆژانە',
    showInSidebar: true
  },
  {
    id: 'system-settings',
    path: '/settings',
    component: <SystemSettings />,
    icon: SettingsIcon,
    title: 'ڕێکخستنەکان',
    showInSidebar: true
  }
]
