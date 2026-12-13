import React from 'react';
import { AppShell, AppShellProps } from '../ui/AppShell';

export const AppLayout: React.FC<AppShellProps> = (props) => {
  return <AppShell {...props} />;
};
