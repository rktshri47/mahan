import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { 
  Building2, 
  Mail, 
  Phone, 
  Calendar, 
  Star, 
  CheckCircle, 
  XCircle,
  Clock,
  AlertTriangle,
  TrendingUp,
  IndianRupee,
  Users,
  Eye,
  Wrench
} from 'lucide-react';
import { ProviderServices } from './ProviderServices';
import { ProviderDeepDiveModal } from './ProviderDeepDiveModal';
import type { ProviderStats } from '@/lib/provider-stats';
import { visibleEmail } from '@/lib/profile';
import { recommendationLabel, staffRoleLabel, type OpenRecommendation, type ProviderAccess } from '@/lib/staff';

interface Provider {
  id: string;
  user_id: string;
  business_name: string;
  contact_email: string;
  contact_phone: string;
  status: string;
  application_date: string;
  average_rating: number | null;
  total_reviews: number | null;
  experience_years?: number | null;
  description?: string | null;
  approved_date?: string | null;
  approved_by?: string | null;
}

interface AdminProviderCardProps {
  provider: Provider;
  onUpdateStatus: (providerId: string, status: string) => void;
  stats: ProviderStats;
  /** review = approve or reject; recommend = read the application and recommend to headquarters; view = profile only. */
  access?: ProviderAccess;
  /** The city recommendation headquarters has not decided on yet. */
  recommendation?: OpenRecommendation | null;
}

export const AdminProviderCard: React.FC<AdminProviderCardProps> = ({
  provider,
  onUpdateStatus,
  stats,
  access = 'review',
  recommendation = null
}) => {
  const [showDeepDive, setShowDeepDive] = useState(false);
  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'pending':
        return { 
          color: 'bg-status-submitted-bg text-status-submitted border-status-submitted/30',
          icon: Clock,
          label: 'Pending Review'
        };
      case 'approved':
        return { 
          color: 'bg-status-completed-bg text-status-completed border-status-completed/30',
          icon: CheckCircle,
          label: 'Approved'
        };
      case 'rejected':
        return { 
          color: 'bg-status-cancelled-bg text-status-cancelled border-status-cancelled/30',
          icon: XCircle,
          label: 'Rejected'
        };
      case 'suspended':
        return { 
          color: 'bg-status-cancelled-bg text-status-cancelled border-status-cancelled/30',
          icon: AlertTriangle,
          label: 'Suspended'
        };
      default:
        return { 
          color: 'bg-muted text-muted-foreground border-border',
          icon: Clock,
          label: status
        };
    }
  };

  const statusConfig = getStatusConfig(provider.status);
  const StatusIcon = statusConfig.icon;

  return (
    <Card className="group hover:shadow-card-hover transition-all duration-300">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg font-semibold flex items-center gap-2">
              <Building2 className="h-5 w-5 text-primary" />
              {provider.business_name}
            </CardTitle>
            <CardDescription className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Applied {new Date(provider.application_date).toLocaleDateString()}
            </CardDescription>
          </div>
          <Badge variant="outline" className={statusConfig.color}>
            <StatusIcon className="h-3 w-3 mr-1" />
            {statusConfig.label}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {provider.status === 'pending' && access !== 'view' && (
          <p className="text-sm rounded-md bg-muted px-3 py-2">
            {recommendation
              ? <><span className="font-medium">{recommendationLabel(recommendation.recommendation)}</span> · {recommendation.recommender_name ?? staffRoleLabel(recommendation.recommender_role)}</>
              : <span className="text-muted-foreground">{access === 'review' ? 'No city recommendation yet' : 'Waiting for your recommendation'}</span>}
          </p>
        )}

        {/* Quick Summary */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <Star className="h-4 w-4 fill-current text-yellow-500" />
            <div>
              <span className="text-sm font-medium">{(provider.average_rating ?? 0).toFixed(1)}/5</span>
              <p className="text-xs text-muted-foreground">{provider.total_reviews} reviews</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-muted-foreground" />
            <div>
              <span className="text-sm font-medium">{stats.completedJobs}</span>
              <p className="text-xs text-muted-foreground">Jobs completed</p>
            </div>
          </div>
        </div>

        <Separator />

        {/* Contact & Experience */}
        <div className="space-y-2 text-sm">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Mail className="h-3 w-3" />
            <span className="truncate">{visibleEmail(provider.contact_email) ?? 'Contact email needed'}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Phone className="h-3 w-3" />
            <span>{provider.contact_phone}</span>
          </div>
          {provider.experience_years && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <TrendingUp className="h-3 w-3" />
              <span>{provider.experience_years}+ years experience</span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <Separator />
        <div className="space-y-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setShowDeepDive(true)}
            className="w-full"
          >
            <Eye className="w-4 h-4 mr-2" />
            View Complete Profile
          </Button>
          
          {access !== 'view' && (
            <Button size="sm" variant="outline" className="w-full" onClick={() => onUpdateStatus(provider.id, provider.status)}>
              {access === 'review' ? 'Review application & KYC' : provider.status === 'pending' ? (recommendation ? 'Change recommendation' : 'Review & recommend') : 'View application & KYC'}
            </Button>
          )}
          {access === 'review' && <div className="flex gap-2">
            {provider.status === 'pending' && (
              <>
                <Button
                  size="sm"
                  onClick={() => onUpdateStatus(provider.id, 'approved')}
                  className="flex-1"
                >
                  <CheckCircle className="w-4 h-4 mr-1" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onUpdateStatus(provider.id, 'rejected')}
                  className="flex-1"
                >
                  <XCircle className="w-4 h-4 mr-1" />
                  Reject
                </Button>
              </>
            )}
            
            
            {provider.status === 'suspended' && (
              <Button
                size="sm"
                onClick={() => onUpdateStatus(provider.id, 'approved')}
                className="flex-1"
              >
                <CheckCircle className="w-4 h-4 mr-1" />
                Reactivate
              </Button>
            )}
            
            {provider.status === 'rejected' && (
              <Button
                size="sm"
                onClick={() => onUpdateStatus(provider.id, 'pending')}
                className="flex-1"
              >
                <Clock className="w-4 h-4 mr-1" />
                Review Again
              </Button>
            )}
          </div>}
        </div>
      </CardContent>

      {/* Deep Dive Modal */}
      <ProviderDeepDiveModal
        provider={provider}
        isOpen={showDeepDive}
        onClose={() => setShowDeepDive(false)}
        onUpdateStatus={onUpdateStatus}
        stats={stats}
        canReview={access === 'review'}
      />
    </Card>
  );
};