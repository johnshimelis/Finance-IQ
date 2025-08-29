'use client';

import React, { useState } from 'react';
import { Bell, X, CheckCircle, AlertTriangle, AlertCircle, Info, Filter, Database, CloudOff, Shield, Wifi, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useNotification } from '../context/NotificationContext';

interface Notification {
  id: string;
  type: 'error' | 'success' | 'warning' | 'info';
  title: string;
  message: string;
  timestamp: Date;
  read: boolean;
  action?: {
    label: string;
    onClick: () => void;
  };
  category?: 'netsuite' | 'data' | 'auth' | 'network' | 'system' | 'general';
  source?: string;
}

export function NotificationIcon() {
  const { getUnreadCount, getNotifications, markAsRead, markAllAsRead, clearNotifications, getNotificationsByCategory } = useNotification();
  const [isOpen, setIsOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  
  const unreadCount = getUnreadCount();
  const allNotifications = getNotifications();
  
  // Filter notifications based on active filter
  const notifications = activeFilter 
    ? getNotificationsByCategory(activeFilter)
    : allNotifications;

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'info':
        return <Info className="w-4 h-4 text-blue-500" />;
      default:
        return <Info className="w-4 h-4 text-gray-500" />;
    }
  };

  const getCategoryIcon = (category?: string) => {
    switch (category) {
      case 'netsuite':
        return <Database className="w-3 h-3 text-blue-500" />;
      case 'data':
        return <CloudOff className="w-3 h-3 text-purple-500" />;
      case 'auth':
        return <Shield className="w-3 h-3 text-orange-500" />;
      case 'network':
        return <Wifi className="w-3 h-3 text-green-500" />;
      case 'system':
        return <Settings className="w-3 h-3 text-gray-500" />;
      default:
        return <Info className="w-3 h-3 text-gray-400" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'error':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'warning':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'success':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'info':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getCategoryColor = (category?: string) => {
    switch (category) {
      case 'netsuite':
        return 'bg-blue-100 text-blue-800';
      case 'data':
        return 'bg-purple-100 text-purple-800';
      case 'auth':
        return 'bg-orange-100 text-orange-800';
      case 'network':
        return 'bg-green-100 text-green-800';
      case 'system':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-600';
    }
  };

  const formatTime = (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - timestamp.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  const getCategoryCount = (category: string) => {
    return getNotificationsByCategory(category).length;
  };

  const getUnreadCategoryCount = (category: string) => {
    return getNotificationsByCategory(category).filter((n: Notification) => !n.read).length;
  };

  const categories = [
    { key: null, label: 'All', icon: <Bell className="w-4 h-4" /> },
    { key: 'netsuite', label: 'NetSuite', icon: <Database className="w-4 h-4" /> },
    { key: 'data', label: 'Data', icon: <CloudOff className="w-4 h-4" /> },
    { key: 'auth', label: 'Auth', icon: <Shield className="w-4 h-4" /> },
    { key: 'network', label: 'Network', icon: <Wifi className="w-4 h-4" /> },
    { key: 'system', label: 'System', icon: <Settings className="w-4 h-4" /> }
  ];

  return (
    <div className="relative">
      <Button
        variant="outline"
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        className="relative h-8 w-8 rounded-full bg-white/10 hover:bg-white/20 border-white/20 text-white hover:text-white transition-colors"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <Badge 
            variant="destructive" 
            className="absolute -top-1 -right-1 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs font-bold"
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </Badge>
        )}
      </Button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border border-gray-200 max-h-96 overflow-hidden z-[999999999]">
          <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
            <h3 className="font-semibold text-gray-900">Notifications</h3>
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={markAllAsRead}
                className="text-xs text-gray-600 hover:text-gray-900"
              >
                Mark all read
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={clearNotifications}
                className="text-xs text-red-600 hover:text-red-700"
              >
                Clear all
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsOpen(false)}
                className="text-xs text-gray-600 hover:text-gray-900"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center space-x-1 p-2 border-b border-gray-200 bg-gray-25">
            {categories.map((category) => {
              const count = category.key ? getCategoryCount(category.key) : allNotifications.length;
              const unreadCount = category.key ? getUnreadCategoryCount(category.key) : getUnreadCount();
              
              return (
                <button
                  key={category.key || 'all'}
                  onClick={() => setActiveFilter(category.key)}
                  className={`flex items-center space-x-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                    activeFilter === category.key
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  {category.icon}
                  <span>{category.label}</span>
                  {count > 0 && (
                    <Badge variant="secondary" className="ml-1 h-4 w-4 p-0 text-xs">
                      {unreadCount > 0 ? unreadCount : count}
                    </Badge>
                  )}
                </button>
              );
            })}
          </div>

          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-6 text-center text-gray-500">
                <Bell className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p>{activeFilter ? `No ${activeFilter} notifications` : 'No notifications'}</p>
              </div>
            ) : (
              notifications.map((notification: Notification) => (
                <div
                  key={notification.id}
                  className={`p-4 border-b border-gray-100 hover:bg-gray-50 transition-colors cursor-pointer ${
                    !notification.read ? 'bg-blue-50' : ''
                  }`}
                  onClick={() => markAsRead(notification.id)}
                >
                  <div className="flex items-start space-x-3">
                    {getTypeIcon(notification.type)}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <p className={`text-sm font-medium ${getTypeColor(notification.type).split(' ')[0]}`}>
                            {notification.title}
                          </p>
                          {notification.category && (
                            <Badge 
                              variant="outline" 
                              className={`text-xs px-2 py-0 h-5 ${getCategoryColor(notification.category)}`}
                            >
                              <div className="flex items-center space-x-1">
                                {getCategoryIcon(notification.category)}
                                <span>{notification.category}</span>
                              </div>
                            </Badge>
                          )}
                        </div>
                        <span className="text-xs text-gray-400">
                          {formatTime(notification.timestamp)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <p className="text-sm text-gray-600 flex-1 mr-3">
                          {notification.message}
                        </p>
                        {notification.action && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              notification.action?.onClick();
                            }}
                            className="text-xs h-7 px-3 bg-blue-600 hover:bg-blue-700 text-white border-0 flex-shrink-0"
                          >
                            {notification.action.label}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
