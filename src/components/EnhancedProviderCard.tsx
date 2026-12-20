import { Phone, Mail, Star, Award, Calendar, MapPin } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { StarRating } from './StarRating';

interface Provider {
  id: string;
  business_name: string;
  description?: string | null;
  contact_phone: string;
  contact_email: string;
  experience_years?: number | null;
  average_rating?: number | null;
  total_reviews?: number | null;
}

interface EnhancedProviderCardProps {
  provider: Provider;
  assignedAt?: string | null | undefined;
  showContactActions?: boolean | null;
}

export function EnhancedProviderCard({ 
  provider, 
  assignedAt, 
  showContactActions = true 
}: EnhancedProviderCardProps) {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const handleCall = () => {
    window.open(`tel:${provider.contact_phone}`, '_self');
  };

  const handleEmail = () => {
    window.open(`mailto:${provider.contact_email}`, '_self');
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Award className="w-4 h-4 text-primary" />
          Assigned Provider
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Provider Header */}
        <div className="flex items-start gap-3">
          <Avatar className="w-12 h-12">
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
              {getInitials(provider.business_name)}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-foreground truncate">
              {provider.business_name}
            </h4>
            
            {/* Rating */}
            {provider.average_rating && provider.average_rating > 0 && (
              <div className="flex items-center gap-1 mt-1">
                <StarRating 
                  rating={provider.average_rating} 
                  readonly 
                  size="sm" 
                />
                <span className="text-xs text-muted-foreground">
                  ({provider.total_reviews || 0} reviews)
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Provider Details */}
        <div className="space-y-2">
          {provider.experience_years && provider.experience_years > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <Calendar className="w-3 h-3 text-muted-foreground" />
              <span className="text-muted-foreground">
                {provider.experience_years} years of experience
              </span>
            </div>
          )}

          {assignedAt && (
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="w-3 h-3 text-muted-foreground" />
              <span className="text-muted-foreground">
                Assigned on {new Date(assignedAt).toLocaleDateString()}
              </span>
            </div>
          )}
        </div>

        {/* Description */}
        {provider.description && (
          <div className="bg-muted rounded-lg p-3">
            <p className="text-sm text-muted-foreground">
              {provider.description}
            </p>
          </div>
        )}

        {/* Contact Information */}
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <Phone className="w-3 h-3 text-muted-foreground" />
            <span className="text-muted-foreground">{provider.contact_phone}</span>
          </div>
          
          <div className="flex items-center gap-2 text-sm">
            <Mail className="w-3 h-3 text-muted-foreground" />
            <span className="text-muted-foreground truncate">{provider.contact_email}</span>
          </div>
        </div>

        {/* Contact Actions */}
        {showContactActions && (
          <div className="flex gap-2 pt-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleCall}
              className="flex-1"
            >
              <Phone className="w-3 h-3 mr-1" />
              Call
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleEmail}
              className="flex-1"
            >
              <Mail className="w-3 h-3 mr-1" />
              Email
            </Button>
          </div>
        )}

        {/* Professional Badge */}
        <div className="flex justify-center pt-2">
          <Badge variant="secondary" className="text-xs">
            Verified Professional
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}