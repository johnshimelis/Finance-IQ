"use client";

import React, { createContext, useContext, ReactNode } from 'react';
import { useNetSuiteAuthNotification, NetSuiteAuthNotification } from '../components/NetSuiteAuthNotification';

interface NetSuiteAuthContextType {
  showTokenRefreshError: () => void;
  showConnectionError: () => void;
  showAuthRequired: () => void;
  showCustomNotification: (config: {
    type?: 'warning' | 'error' | 'info';
    title?: string;
    message?: string;
  }) => void;
  hideNotification: () => void;
}

const NetSuiteAuthContext = createContext<NetSuiteAuthContextType | undefined>(undefined);

export function NetSuiteAuthProvider({ children }: { children: ReactNode }) {
  const {
    isVisible,
    notificationConfig,
    showNotification,
    hideNotification,
    showTokenRefreshError,
    showConnectionError,
    showAuthRequired,
  } = useNetSuiteAuthNotification();

  const showCustomNotification = (config: {
    type?: 'warning' | 'error' | 'info';
    title?: string;
    message?: string;
  }) => {
    showNotification(config);
  };

  const handleRefresh = () => {
    // Implement refresh logic here
    console.log('Refreshing NetSuite connection...');
    hideNotification();
    // You can add actual refresh logic here
    window.location.reload();
  };

  const handleReauthenticate = () => {
    // Implement re-authentication logic here
    console.log('Redirecting to NetSuite authentication...');
    hideNotification();
    // Redirect to NetSuite auth page or open auth modal
    // window.location.href = '/auth/netsuite';
  };

  return (
    <NetSuiteAuthContext.Provider
      value={{
        showTokenRefreshError,
        showConnectionError,
        showAuthRequired,
        showCustomNotification,
        hideNotification,
      }}
    >
      {children}
      
      {/* Global notification component */}
      <NetSuiteAuthNotification
        isVisible={isVisible}
        onClose={hideNotification}
        onRefresh={handleRefresh}
        onReauthenticate={handleReauthenticate}
        type={notificationConfig.type}
        title={notificationConfig.title}
        message={notificationConfig.message}
        autoHide={true}
        autoHideDelay={15000} // 15 seconds
      />
    </NetSuiteAuthContext.Provider>
  );
}

export function useNetSuiteAuth() {
  const context = useContext(NetSuiteAuthContext);
  if (context === undefined) {
    throw new Error('useNetSuiteAuth must be used within a NetSuiteAuthProvider');
  }
  return context;
} 