import React, { useState } from 'react';
import { ToastProvider } from './contexts/ToastContext';
import { AuthProvider } from './contexts/AuthContext';
import { DataProvider } from './contexts/DataContext';
import { AppLayout } from './components/layout/AppLayout';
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
import { Settings } from './pages/Settings';

export const AppContent: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<NavigationPage>('Dashboard');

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
        return <PriceCatalog />;
      case 'Invoice':
        return <InvoicePage />;
      case 'Master':
        return <Master />;
      case 'Settings':
        return <Settings />;
      default:
        return <Dashboard onNavigate={setCurrentPage} />;
    }
  };

  return (
    <AppLayout currentPage={currentPage} onNavigate={setCurrentPage}>
      {renderPage()}
    </AppLayout>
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
