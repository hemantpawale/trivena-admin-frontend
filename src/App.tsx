import React, { useState } from 'react';
import { ToastProvider } from './contexts/ToastContext';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import { AppShell } from './components/ui/AppShell';
import { NavigationPage } from './types';

// Pages
import { Dashboard } from './pages/Dashboard';
import { PurchaseDetails } from './pages/PurchaseDetails';
import { SellingDetails } from './pages/SellingDetails';
import { Expenses } from './pages/Expenses';
import { PriceTag } from './pages/PriceTag';
import { PriceCatalog } from './pages/PriceCatalog';
import { InvoicePage } from './pages/Invoice';
import { Master } from './pages/Master';
import { Inventory } from './pages/Inventory';
import { Exhibition } from './pages/Exhibition';
import { Settings } from './pages/Settings';
import { LoginPage } from './pages/LoginPage';

export const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<NavigationPage>('Dashboard');

  if (!loading && !user) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (currentPage) {
      case 'Dashboard':
        return <Dashboard onNavigate={setCurrentPage} />;
      case 'Purchase Details':
        return <PurchaseDetails />;
      case 'Selling Details':
        return <SellingDetails />;
      case 'Expenses':
        return <Expenses />;
      case 'Price Tag':
        return <PriceTag />;
      case 'Price Catalog':
        return <PriceCatalog onNavigate={setCurrentPage} />;
      case 'Invoice':
        return <InvoicePage />;
      case 'Master':
        return <Master />;
      case 'Inventory':
        return <Inventory onNavigate={setCurrentPage} />;
      case 'Exhibition':
        return <Exhibition />;
      case 'Settings':
        return <Settings />;
      default:
        return <Dashboard onNavigate={setCurrentPage} />;
    }
  };

  return (
    <AppShell currentPage={currentPage} onNavigate={setCurrentPage}>
      {renderPage()}
    </AppShell>
  );
};

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <DataProvider>
          <AppContent />
        </DataProvider>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
