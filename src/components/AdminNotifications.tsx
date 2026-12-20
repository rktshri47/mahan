import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { 
  Bell, 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  User, 
  Star,
  IndianRupee,
  Calendar,
  X,
  Filter
} from 'lucide-react';

interface Notification {
  id: string;
  type: 'provider_application' | 'booking_update' | 'payment_issue' | 'customer_review' | 'system_alert';
  title: string;
  message: string;
  timestamp: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  read: boolean;
  actionRequired?: boolean;
  relatedId?: string;
}

interface AdminNotificationsProps {
  notifications?: Notification[];
  onMarkAsRead?: (notificationId: string) => void;
  onDismiss?: (notificationId: string) => void;
}

export const AdminNotifications: React.FC<AdminNotificationsProps> = ({
  notifications = [],
  onMarkAsRead,
  onDismiss
}) => {
  const [filter, setFilter] = useState<'all' | 'unread' | 'urgent'>('all');

  // Mock notifications for demonstration
  const mockNotifications: Notification[] = [
    {
      id: '1',
      type: 'provider_application',
      title: 'New Provider Application',
      message: 'CleanMax Services has submitted their application for review.',
      timestamp: new Date(Date.now() - 10 * 60000).toISOString(), // 10 minutes ago
      priority: 'high',
      read: false,
      actionRequired: true,
      relatedId: 'provider_123'
    },
    {
      id: '2',
      type: 'booking_update',
      title: 'Booking Completed',
      message: 'Job #BK789 has been marked as completed by the provider.',
      timestamp: new Date(Date.now() - 30 * 60000).toISOString(), // 30 minutes ago
      priority: 'medium',
      read: false,
      actionRequired: false,
      relatedId: 'booking_789'
    },
    {
      id: '3',
      type: 'customer_review',
      title: 'New 5-Star Review',
      message: 'Customer rated QuickFix Plumbers 5 stars with excellent feedback.',
      timestamp: new Date(Date.now() - 2 * 60 * 60000).toISOString(), // 2 hours ago
      priority: 'low',
      read: true,
      actionRequired: false,
      relatedId: 'review_456'
    },
    {
      id: '4',
      type: 'payment_issue',
      title: 'Payment Failed',
      message: 'Payment processing failed for booking #BK654. Customer needs assistance.',
      timestamp: new Date(Date.now() - 4 * 60 * 60000).toISOString(), // 4 hours ago
      priority: 'urgent',
      read: false,
      actionRequired: true,
      relatedId: 'booking_654'
    },
    {
      id: '5',
      type: 'system_alert',
      title: 'High Server Load',
      message: 'Server response time is above normal. Monitor performance.',
      timestamp: new Date(Date.now() - 6 * 60 * 60000).toISOString(), // 6 hours ago
      priority: 'medium',
      read: true,
      actionRequired: false
    }
  ];

  const notificationList = notifications.length > 0 ? notifications : mockNotifications;
  const filteredNotifications = notificationList.filter(notification => {
    if (filter === 'unread') return !notification.read;
    if (filter === 'urgent') return notification.priority === 'urgent';
    return true;
  });

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'provider_application':
        return User;
      case 'booking_update':
        return Calendar;
      case 'payment_issue':
        return IndianRupee;
      case 'customer_review':
        return Star;
      case 'system_alert':
        return AlertTriangle;
      default:
        return Bell;
    }
  };

  const getPriorityConfig = (priority: Notification['priority']) => {
    switch (priority) {
      case 'urgent':
        return { 
          color: 'bg-status-cancelled-bg text-status-cancelled border-status-cancelled/30',
          indicator: 'bg-status-cancelled'
        };
      case 'high':
        return { 
          color: 'bg-status-in-progress-bg text-status-in-progress border-status-in-progress/30',
          indicator: 'bg-status-in-progress'
        };
      case 'medium':
        return { 
          color: 'bg-status-assigned-bg text-status-assigned border-status-assigned/30',
          indicator: 'bg-status-assigned'
        };
      case 'low':
        return { 
          color: 'bg-status-completed-bg text-status-completed border-status-completed/30',
          indicator: 'bg-status-completed'
        };
      default:
        return { 
          color: 'bg-muted text-muted-foreground border-border',
          indicator: 'bg-muted-foreground'
        };
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffInMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));

    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)}h ago`;
    return `${Math.floor(diffInMinutes / 1440)}d ago`;
  };

  const unreadCount = notificationList.filter(n => !n.read).length;
  const urgentCount = notificationList.filter(n => n.priority === 'urgent' && !n.read).length;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
              {unreadCount > 0 && (
                <Badge variant="outline" className="bg-primary/10 text-primary">
                  {unreadCount} new
                </Badge>
              )}
            </CardTitle>
            <CardDescription>
              Stay updated with platform activities and alerts
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={filter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('all')}
            >
              All
            </Button>
            <Button
              variant={filter === 'unread' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('unread')}
              className="relative"
            >
              Unread
              {unreadCount > 0 && (
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-primary rounded-full" />
              )}
            </Button>
            <Button
              variant={filter === 'urgent' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setFilter('urgent')}
              className="relative"
            >
              Urgent
              {urgentCount > 0 && (
                <div className="absolute -top-1 -right-1 w-2 h-2 bg-status-cancelled rounded-full" />
              )}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-96">
          <div className="space-y-3">
            {filteredNotifications.map((notification, index) => {
              const Icon = getNotificationIcon(notification.type);
              const priorityConfig = getPriorityConfig(notification.priority);
              
              return (
                <div key={notification.id}>
                  <div className={`p-4 rounded-lg border transition-all duration-200 hover:shadow-xs ${
                    notification.read ? 'bg-muted/30' : 'bg-card shadow-xs'
                  }`}>
                    <div className="flex items-start gap-3">
                      <div className="relative">
                        <div className={`p-2 rounded-lg ${priorityConfig.color}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        {!notification.read && (
                          <div className={`absolute -top-1 -right-1 w-3 h-3 ${priorityConfig.indicator} rounded-full`} />
                        )}
                      </div>
                      
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between">
                          <h4 className={`text-sm font-medium ${
                            notification.read ? 'text-muted-foreground' : 'text-foreground'
                          }`}>
                            {notification.title}
                          </h4>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">
                              {formatTimestamp(notification.timestamp)}
                            </span>
                            {onDismiss && (
                              <button
                                onClick={() => onDismiss(notification.id)}
                                className="text-muted-foreground hover:text-foreground transition-colors"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        
                        <p className={`text-sm ${
                          notification.read ? 'text-muted-foreground' : 'text-foreground'
                        }`}>
                          {notification.message}
                        </p>
                        
                        <div className="flex items-center gap-2 pt-2">
                          <Badge variant="outline" className={priorityConfig.color}>
                            {notification.priority.toUpperCase()}
                          </Badge>
                          
                          {notification.actionRequired && (
                            <Badge variant="outline" className="bg-status-in-progress-bg text-status-in-progress border-status-in-progress/30">
                              <Clock className="h-3 w-3 mr-1" />
                              Action Required
                            </Badge>
                          )}
                          
                          {!notification.read && onMarkAsRead && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => onMarkAsRead(notification.id)}
                              className="text-xs h-6 px-2"
                            >
                              Mark as read
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {index < filteredNotifications.length - 1 && <Separator className="my-2" />}
                </div>
              );
            })}
          </div>
          
          {filteredNotifications.length === 0 && (
            <div className="text-center py-8">
              <Bell className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground">
                {filter === 'unread' ? 'No unread notifications' : 
                 filter === 'urgent' ? 'No urgent notifications' : 
                 'No notifications'}
              </p>
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};