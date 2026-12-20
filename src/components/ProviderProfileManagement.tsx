import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  User, 
  Mail, 
  Phone, 
  Building, 
  Edit3, 
  Save, 
  X,
  Star,
  Award,
  Calendar,
  MapPin
} from "lucide-react";
import { LocationInput } from './LocationInput';
import { PhotoUpload } from './PhotoUpload';

interface ProviderProfile {
  id: string;
  user_id: string;
  business_name: string;
  contact_email: string;
  contact_phone: string;
  description?: string | null;
  experience_years: number | null;
  average_rating: number | null;
  total_reviews: number | null;
  status: string;
  created_at: string;
  profile_photo_url?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  coordinates?: { lat: number; lng: number } | null;
  service_radius?: number | null;
}

interface ProviderProfileManagementProps {
  profile: ProviderProfile;
  onUpdateProfile?: (updates: Partial<ProviderProfile>) => Promise<void>;
}

export function ProviderProfileManagement({ 
  profile, 
  onUpdateProfile 
}: ProviderProfileManagementProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [editData, setEditData] = useState({
    business_name: profile.business_name,
    contact_email: profile.contact_email,
    contact_phone: profile.contact_phone,
    description: profile.description || '',
    experience_years: profile.experience_years,
    profile_photo_url: profile.profile_photo_url || null,
    address: profile.address || '',
    city: profile.city || '',
    state: profile.state || '',
    coordinates: profile.coordinates || null,
    service_radius: profile.service_radius || 10,
  });

  const handleSave = async () => {
    if (!onUpdateProfile) return;
    
    setIsLoading(true);
    try {
      await onUpdateProfile(editData);
      setIsEditing(false);
    } catch (error) {
      console.error('Error updating profile:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setEditData({
      business_name: profile.business_name,
      contact_email: profile.contact_email,
      contact_phone: profile.contact_phone,
      description: profile.description || '',
      experience_years: profile.experience_years,
      profile_photo_url: profile.profile_photo_url || null,
      address: profile.address || '',
      city: profile.city || '',
      state: profile.state || '',
      coordinates: profile.coordinates || null,
      service_radius: profile.service_radius || 10,
    });
    setIsEditing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-status-completed text-status-completed-bg';
      case 'pending':
        return 'bg-status-in-progress text-status-in-progress-bg';
      case 'rejected':
        return 'bg-status-cancelled text-status-cancelled-bg';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <div className="space-y-6">
      {/* Profile Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Building className="w-5 h-5 text-primary" />
                Provider Profile
              </CardTitle>
              <CardDescription>
                Manage your business information and service details
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge className={getStatusColor(profile.status)}>
                {profile.status.charAt(0).toUpperCase() + profile.status.slice(1)}
              </Badge>
              {!isEditing ? (
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => setIsEditing(true)}
                >
                  <Edit3 className="w-4 h-4 mr-1" />
                  Edit Profile
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    onClick={handleSave}
                    disabled={isLoading}
                  >
                    <Save className="w-4 h-4 mr-1" />
                    Save
                  </Button>
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={handleCancel}
                    disabled={isLoading}
                  >
                    <X className="w-4 h-4 mr-1" />
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {/* Profile Photo */}
            <div className="flex justify-center">
              {isEditing ? (
                <PhotoUpload
                  onPhotoChange={(photoUrl) => setEditData(prev => ({ ...prev, profile_photo_url: photoUrl }))}
                  currentPhotoUrl={editData.profile_photo_url}
                  userId={profile.user_id}
                  label="Profile Photo"
                />
              ) : profile.profile_photo_url ? (
                <img
                  src={profile.profile_photo_url}
                  alt="Profile"
                  className="w-24 h-24 rounded-full object-cover border-4 border-background shadow-lg"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-muted flex items-center justify-center">
                  <User className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
            </div>

            {/* Business Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="business_name">Business Name</Label>
                {isEditing ? (
                  <Input
                    id="business_name"
                    value={editData.business_name}
                    onChange={(e) => setEditData(prev => ({ ...prev, business_name: e.target.value }))}
                    placeholder="Enter business name"
                  />
                ) : (
                  <div className="flex items-center gap-2 p-2 bg-muted/30 rounded-md">
                    <Building className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">{profile.business_name}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="experience_years">Years of Experience</Label>
                {isEditing ? (
                  <Input
                    id="experience_years"
                    type="number"
                    min="0"
                    value={editData.experience_years ?? ''}
                    onChange={(e) => setEditData(prev => ({ ...prev, experience_years: parseInt(e.target.value) || 0 }))}
                    placeholder="Years of experience"
                  />
                ) : (
                  <div className="flex items-center gap-2 p-2 bg-muted/30 rounded-md">
                    <Award className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">{profile.experience_years} years</span>
                  </div>
                )}
              </div>
            </div>

            {/* Contact Information */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="contact_email">Email Address</Label>
                {isEditing ? (
                  <Input
                    id="contact_email"
                    type="email"
                    value={editData.contact_email}
                    onChange={(e) => setEditData(prev => ({ ...prev, contact_email: e.target.value }))}
                    placeholder="Enter email address"
                  />
                ) : (
                  <div className="flex items-center gap-2 p-2 bg-muted/30 rounded-md">
                    <Mail className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">{profile.contact_email}</span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="contact_phone">Phone Number</Label>
                {isEditing ? (
                  <Input
                    id="contact_phone"
                    type="tel"
                    value={editData.contact_phone}
                    onChange={(e) => setEditData(prev => ({ ...prev, contact_phone: e.target.value }))}
                    placeholder="Enter phone number"
                  />
                ) : (
                  <div className="flex items-center gap-2 p-2 bg-muted/30 rounded-md">
                    <Phone className="w-4 h-4 text-muted-foreground" />
                    <span className="font-medium">{profile.contact_phone}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Business Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Business Description</Label>
              {isEditing ? (
                <Textarea
                  id="description"
                  value={editData.description}
                  onChange={(e) => setEditData(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Describe your business and services..."
                  rows={3}
                />
              ) : (
                <div className="p-3 bg-muted/30 rounded-md min-h-[80px]">
                  <p className="text-sm text-muted-foreground">
                    {profile.description || 'No description provided yet. Add a description to help customers understand your services better.'}
                  </p>
                </div>
              )}
            </div>

            {/* Location Information */}
            <div className="space-y-2">
              <Label>Service Location</Label>
              {isEditing ? (
                <LocationInput
                  onLocationChange={(location) => setEditData(prev => ({
                    ...prev,
                    address: location.address,
                    city: location.city,
                    state: location.state,
                    coordinates: location.coordinates,
                    service_radius: location.serviceRadius,
                  }))}
                  initialLocation={{
                    address: editData.address,
                    city: editData.city,
                    state: editData.state,
                    serviceRadius: editData.service_radius,
                  }}
                />
              ) : (
                <div className="p-3 bg-muted/30 rounded-md space-y-2">
                  {profile.address ? (
                    <>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm">{profile.address}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{profile.city}, {profile.state}</span>
                        <span>•</span>
                        <span>Service radius: {profile.service_radius || 10} km</span>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      No location provided yet. Add your service location to help customers find you.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Performance Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
            <Star className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <div className="text-2xl font-bold">{(profile.average_rating ?? 0).toFixed(1)}</div>
              <div className="flex">
                {Array.from({ length: 5 }, (_, i) => (
                  <Star 
                    key={i} 
                    className={`w-4 h-4 ${i < Math.floor(profile.average_rating ?? 0) 
                      ? 'fill-yellow-500 text-yellow-500' 
                      : 'text-muted-foreground'
                    }`} 
                  />
                ))}
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Based on {profile.total_reviews} reviews
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Reviews</CardTitle>
            <User className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{profile.total_reviews}</div>
            <p className="text-xs text-muted-foreground mt-1">
              Customer feedback received
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Member Since</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {new Date(profile.created_at).getFullYear()}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {new Date(profile.created_at).toLocaleDateString('en-US', { 
                month: 'long', 
                day: 'numeric' 
              })}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Profile Status Information */}
      {profile.status !== 'approved' && (
        <Card className="border-accent/20 bg-accent/5">
          <CardContent className="pt-6">
            <div className="flex items-start gap-3">
              <div className="w-2 h-2 bg-accent rounded-full mt-2"></div>
              <div>
                <h4 className="font-medium text-accent mb-1">Profile Status: {profile.status}</h4>
                {profile.status === 'pending' && (
                  <p className="text-sm text-muted-foreground">
                    Your profile is under review. You'll be notified once it's approved and you can start accepting bookings.
                  </p>
                )}
                {profile.status === 'rejected' && (
                  <p className="text-sm text-muted-foreground">
                    Your profile needs updates before approval. Please review your information and contact support if needed.
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}