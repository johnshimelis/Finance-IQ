"use client";

import React, { useState, useEffect } from 'react';
import { AlertTriangle, RefreshCw, X, CheckCircle, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface NetSuiteAuthNotificationProps {
  isVisible: boolean;
  onClose: () => void;
  onRefresh: () => void;
  onReauthenticate: () => void;
  type?: 'warning' | 'error' | 'info';
  title?: string;
  message?: string;
  autoHide?: boolean;
  autoHideDelay?: number;
}

export function NetSuiteAuthNotification({
  isVisible,
  onClose,
  onRefresh,
  onReauthenticate,
  type = 'warning',
  title = 'NetSuite Connection Issue',
  message = 'Your NetSuite connection needs attention. Please refresh or re-authenticate to continue.',
  autoHide = true,
  autoHideDelay = 10000, // 10 seconds
}: NetSuiteAuthNotificationProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [timeLeft, setTimeLeft] = useState(autoHideDelay / 1000);

  useEffect(() => {
    if (!isVisible || !autoHide) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isVisible, autoHide, autoHideDelay, onClose]);

  useEffect(() => {
    if (isVisible) {
      setTimeLeft(autoHideDelay / 1000);
    }
  }, [isVisible, autoHideDelay]);

  const getTypeStyles = () => {
    switch (type) {
      case 'error':
        return {
          bg: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
          icon: 'text-red-500',
          text: 'text-red-800',
          button: 'bg-red-600 hover:bg-red-700 text-white',
          secondaryButton: 'border-red-300 text-red-700 hover:bg-red-50 dark:bg-red-900/20'
        };
      case 'warning':
        return {
          bg: 'bg-amber-50 border-amber-200',
          icon: 'text-amber-500',
          text: 'text-amber-800',
          button: 'bg-amber-600 hover:bg-amber-700 text-white',
          secondaryButton: 'border-amber-300 text-amber-700 hover:bg-amber-50'
        };
      default:
        return {
          bg: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
          icon: 'text-blue-500',
          text: 'text-blue-800 dark:text-blue-300',
          button: 'bg-blue-600 hover:bg-blue-700 text-white',
          secondaryButton: 'border-blue-300 text-blue-700 hover:bg-blue-50 dark:bg-blue-900/20'
        };
    }
  };

  const styles = getTypeStyles();

  if (!isVisible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 100, scale: 0.9 }}
        animate={{ opacity: 1, x: 0, scale: 1 }}
        exit={{ opacity: 0, x: 100, scale: 0.9 }}
        transition={{ 
          type: "spring", 
          stiffness: 300, 
          damping: 30,
          duration: 0.3 
        }}
        className={`fixed top-4 right-4 z-50 w-96 max-w-sm ${styles.bg} border rounded-xl shadow-xl backdrop-blur-sm`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 pb-3">
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-lg ${styles.icon} bg-white/60`}>
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className={`font-semibold text-sm ${styles.text}`}>
                {title}
              </h3>
              {autoHide && (
                <div className="flex items-center space-x-1 mt-1">
                  <div className="w-16 bg-white/40 rounded-full h-1.5">
                    <motion.div
                      className={`h-full rounded-full ${styles.button}`}
                      initial={{ width: '100%' }}
                      animate={{ width: `${(timeLeft / (autoHideDelay / 1000)) * 100}%` }}
                      transition={{ duration: 1, ease: 'linear' }}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {timeLeft}s
                  </span>
                </div>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className={`p-1 rounded-lg hover:bg-white/40 transition-colors ${styles.text}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Message */}
        <div className="px-4 pb-4">
          <p className={`text-sm ${styles.text} leading-relaxed`}>
            {message}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-2 p-4 pt-2">
          <button
            onClick={onRefresh}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${styles.button} hover:shadow-md transform hover:scale-105`}
          >
            <RefreshCw className="h-4 w-4" />
            <span>Refresh</span>
          </button>
          
          <button
            onClick={onReauthenticate}
            className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-sm font-medium border transition-all duration-200 ${styles.secondaryButton} hover:shadow-md transform hover:scale-105`}
          >
            <ExternalLink className="h-4 w-4" />
            <span>Re-authenticate</span>
          </button>
        </div>

        {/* Success indicator */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: isHovered ? 1 : 0, scale: isHovered ? 1 : 0.8 }}
          className="absolute -bottom-2 -left-2 bg-white rounded-full p-1 shadow-lg"
        >
          <CheckCircle className="h-4 w-4 text-green-500" />
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

// Hook for managing the notification state
export function useNetSuiteAuthNotification() {
  const [isVisible, setIsVisible] = useState(false);
  const [notificationConfig, setNotificationConfig] = useState({
    type: 'warning' as const,
    title: 'NetSuite Connection Issue',
    message: 'Your NetSuite connection needs attention. Please refresh or re-authenticate to continue.',
  });

  const showNotification = (config?: Partial<typeof notificationConfig>) => {
    if (config) {
      setNotificationConfig(prev => ({ ...prev, ...config }));
    }
    setIsVisible(true);
  };

  const hideNotification = () => {
    setIsVisible(false);
  };

  const showTokenRefreshError = () => {
    showNotification({
      type: 'warning',
      title: 'NetSuite Token Expired',
      message: 'Your NetSuite access token has expired. Please refresh or re-authenticate to continue accessing your financial data.',
    });
  };

  const showConnectionError = () => {
    showNotification({
      type: 'error',
      title: 'NetSuite Connection Failed',
      message: 'Unable to connect to NetSuite. Please check your connection and re-authenticate if necessary.',
    });
  };

  const showAuthRequired = () => {
    showNotification({
      type: 'info',
      title: 'NetSuite Authentication Required',
      message: 'Please authenticate with NetSuite to access your financial data and reports.',
    });
  };

  return {
    isVisible,
    notificationConfig,
    showNotification,
    hideNotification,
    showTokenRefreshError,
    showConnectionError,
    showAuthRequired,
  };
} 