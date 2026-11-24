// src/renderer/src/config/pages.jsx
import Dashboard from '../pages/Dashboard'
import PurchaseForm from '../pages/Purchase/PurchaseForm'
import Sellers from '../pages/Sellers'
import Expenses from '../pages/settings/Expenses'
import SystemSettings from '../pages/settings/SystemSettings'

import { LayoutDashboard, ShoppingBag, Users as UsersIcon, Settings as SettingsIcon, Wallet } from 'lucide-react'

// The "id" values are also used for user permissions (models/User.js)
export const PAGES = [
  {
    id: 'dashboard',
    path: '/',
    component: <Dashboard />,
    icon: LayoutDashboard,
    title: 'کڕینەکان',
    showInSidebar: true
  },
  {
    id: 'new-purchase',
    path: '/new-purchase',
    component: <PurchaseForm />,
    icon: ShoppingBag,
    title: 'کڕینی ئاڵتوون / زیو',
    showInSidebar: true
  },
  {
    id: 'sellers',
    path: '/sellers',
    component: <Sellers />,
    icon: UsersIcon,
    title: 'فرۆشیاران',
    showInSidebar: true
  },
  {
    id: 'expenses',
    path: '/expenses',
    component: <Expenses />,
    icon: Wallet,
    title: 'خەرجییەکان',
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
