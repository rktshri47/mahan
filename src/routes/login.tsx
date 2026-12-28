import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "@/lib/router-compat";
import { useAuth } from "@/contexts/AuthContext";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Loader2, Mail, Phone } from "lucide-react";
import { Link } from "@/lib/router-compat";
import mangalHandsLogo from "@/assets/mangal-hands-logo.png.asset.json";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

type AuthMode = 'signin' | 'signup';
type InputType = 'unknown' | 'email' | 'phone';
type AuthStep = 'input' | 'verify-otp' | 'password' | 'details';

// Helper function to safely extract error messages
const toErrorMessage = (error: any): string => {
  if (typeof error === 'string') return error;
  if (error?.message) return error.message;
  if (error?.error_description) return error.error_description;
  if (typeof error === 'object') return JSON.stringify(error);
  return 'An unexpected error occurred';
};

const UnifiedAuth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signUp, sendPhoneOTP, signInWithPhone, signUpWithPhone, requestPasswordReset } = useAuth();
  const { toast } = useToast();
  
  // Centralized redirect logic - auto-redirects authenticated users
  useAuthRedirect();

  const [authMode, setAuthMode] = useState<AuthMode>('signin');
  const [step, setStep] = useState<AuthStep>('input');
  const [inputValue, setInputValue] = useState('');
  const [inputType, setInputType] = useState<InputType>('unknown');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  // Auto-detect input type
  useEffect(() => {
    if (!inputValue.trim()) {
      setInputType('unknown');
      return;
    }

    // Phone: starts with + or all digits (with optional spaces/dashes)
    const phonePattern = /^[\d\s\-+()]+$/;
    // Email: contains @
    const emailPattern = /@/;

    if (emailPattern.test(inputValue)) {
      setInputType('email');
    } else if (phonePattern.test(inputValue)) {
      setInputType('phone');
    } else {
      setInputType('unknown');
    }
  }, [inputValue]);


  const formatPhoneNumber = (phone: string) => {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('91')) return `+${cleaned}`;
    if (cleaned.length === 10) return `+91${cleaned}`;
    return `+${cleaned}`;
  };

  const handleContinue = async () => {
    if (!inputValue.trim()) {
      toast({ title: "Error", description: "Please enter your email or phone number", variant: "destructive" });
      return;
    }

    if (inputType === 'unknown') {
      toast({ title: "Error", description: "Please enter a valid email or phone number", variant: "destructive" });
      return;
    }

    setLoading(true);

    try {
      if (inputType === 'email') {
        // Email flow - go to password step
        setStep('password');
      } else if (inputType === 'phone') {
        // Phone flow - send OTP
        const formattedPhone = formatPhoneNumber(inputValue);
        const { error, demoMode: isDemoMode } = await sendPhoneOTP(formattedPhone, authMode);
        
        if (error) {
          toast({ title: "Error", description: toErrorMessage(error), variant: "destructive" });
          return;
        }

        if (isDemoMode) setDemoMode(true);

        // For signup, we need name before OTP
        if (authMode === 'signup') {
          setStep('details');
        } else {
          setStep('verify-otp');
        }
      }
    } catch (error) {
      toast({ title: "Error", description: "Something went wrong. Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async () => {
    if (!password) {
      toast({ title: "Error", description: "Please enter your password", variant: "destructive" });
      return;
    }

    setLoading(true);

    try {
      if (authMode === 'signin') {
        const { error } = await signIn(inputValue, password);
        if (error) {
          const errorMsg = String(error.message || error).toLowerCase();
          if (errorMsg.includes('invalid login credentials') || errorMsg.includes('invalid') || errorMsg.includes('credentials')) {
            toast({ 
              title: "Invalid credentials", 
              description: "Email or password is incorrect. Please try again.",
              variant: "destructive" 
            });
          } else if (errorMsg.includes('not confirmed') || errorMsg.includes('email not confirmed')) {
            toast({ 
              title: "Email not verified", 
              description: "Please check your inbox and verify your email before signing in.",
              variant: "destructive" 
            });
          } else {
            toast({ title: "Error", description: String(error.message || error), variant: "destructive" });
          }
        } else {
          toast({ title: "Success", description: "Signed in successfully!" });
        }
      } else {
        if (!fullName) {
          toast({ title: "Error", description: "Please enter your full name", variant: "destructive" });
          return;
        }
        const { error } = await signUp(inputValue, password, fullName);
        if (error) {
          const errorMsg = toErrorMessage(error);
          if (errorMsg.includes('already registered')) {
            toast({ 
              title: "Account exists", 
              description: "This email is already registered. Please sign in instead.",
              variant: "destructive" 
            });
          } else {
            toast({ title: "Error", description: errorMsg, variant: "destructive" });
          }
        } else {
          toast({ 
            title: "Success", 
            description: "Account created! Please check your email to verify your account." 
          });
        }
      }
    } catch (error) {
      toast({ title: "Error", description: "Something went wrong. Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setLoading(true);
    try {
      const { error } = await requestPasswordReset(inputValue.trim());
      if (error) {
        toast({ title: "Error", description: toErrorMessage(error), variant: "destructive" });
      } else {
        toast({
          title: "Check your email",
          description: "If an account exists for this email, we've sent a link to set a new password.",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDetailsSubmit = async () => {
    if (!fullName.trim()) {
      toast({ title: "Error", description: "Please enter your full name", variant: "destructive" });
      return;
    }
    setStep('verify-otp');
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== 6) {
      toast({ title: "Error", description: "Please enter a valid 6-digit OTP", variant: "destructive" });
      return;
    }

    setLoading(true);

    try {
      const formattedPhone = formatPhoneNumber(inputValue);

      if (authMode === 'signin') {
        const { error } = await signInWithPhone(formattedPhone, otp);
        if (error) {
          const errorMsg = toErrorMessage(error).toLowerCase();
          if (errorMsg.includes('not registered') || errorMsg.includes('not found')) {
            toast({ 
              title: "Phone not registered", 
              description: "This phone number is not registered. Please sign up first.",
              variant: "destructive" 
            });
          } else if (errorMsg.includes('invalid') || errorMsg.includes('incorrect') || errorMsg.includes('expired')) {
            toast({ 
              title: "Invalid OTP", 
              description: "The OTP code is incorrect or has expired. Please try again.",
              variant: "destructive" 
            });
          } else {
            toast({ title: "Error", description: toErrorMessage(error), variant: "destructive" });
          }
        } else {
          toast({ title: "Success", description: "Signed in successfully!" });
        }
      } else {
        if (!fullName) {
          toast({ title: "Error", description: "Please provide your name", variant: "destructive" });
          return;
        }
        const { error } = await signUpWithPhone(formattedPhone, fullName, otp);
        if (error) {
          const errorMsg = toErrorMessage(error).toLowerCase();
          if (errorMsg.includes('already') || errorMsg.includes('exists') || errorMsg.includes('registered')) {
            toast({ 
              title: "Phone already registered", 
              description: "This phone number is already registered. Try signing in instead.",
              variant: "destructive" 
            });
          } else if (errorMsg.includes('invalid') || errorMsg.includes('incorrect') || errorMsg.includes('expired')) {
            toast({ 
              title: "Invalid OTP", 
              description: "The OTP code is incorrect or has expired. Please try again.",
              variant: "destructive" 
            });
          } else {
            toast({ title: "Error", description: toErrorMessage(error), variant: "destructive" });
          }
        } else {
          toast({ title: "Success", description: "Account created successfully!" });
        }
      }
    } catch (error) {
      toast({ title: "Error", description: "Something went wrong. Please try again.", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStep('input');
    setInputValue('');
    setInputType('unknown');
    setPassword('');
    setFullName('');
    setOtp('');
    setDemoMode(false);
  };

  const handleTabChange = (value: string) => {
    setAuthMode(value as AuthMode);
    resetForm();
  };

  const getInputIcon = () => {
    if (inputType === 'email') return <Mail className="w-4 h-4 text-muted-foreground" />;
    if (inputType === 'phone') return <Phone className="w-4 h-4 text-muted-foreground" />;
    return null;
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-background via-background to-muted flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center text-muted-foreground hover:text-foreground mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to home
        </Link>

        <Card className="border-2 shadow-lg">
          <CardHeader className="space-y-2 items-center">
            <img
              src={mangalHandsLogo.url}
              alt="Mangal Hands logo"
              className="h-14 w-14 rounded-xl object-contain"
            />
            <CardTitle className="text-2xl font-heading text-center">Welcome to Mangal Hands</CardTitle>
            <CardDescription className="text-center">
              Enter your email or phone number to continue
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={authMode} onValueChange={handleTabChange}>
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="signin">Sign In</TabsTrigger>
                <TabsTrigger value="signup">Sign Up</TabsTrigger>
              </TabsList>

              <TabsContent value={authMode} className="space-y-4">
                {step === 'input' && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="input">Email or Phone Number</Label>
                      <div className="relative">
                        <Input
                          id="input"
                          type="text"
                          placeholder="you@example.com or +91 98765 43210"
                          value={inputValue}
                          onChange={(e) => setInputValue(e.target.value)}
                          disabled={loading}
                          className="pr-10"
                        />
                        {getInputIcon() && (
                          <div className="absolute right-3 top-1/2 -translate-y-1/2">
                            {getInputIcon()}
                          </div>
                        )}
                      </div>
                      {inputType !== 'unknown' && (
                        <p className="text-xs text-muted-foreground">
                          {inputType === 'email' ? '📧 Email detected' : '📱 Phone number detected'}
                        </p>
                      )}
                    </div>

                    <Button 
                      onClick={handleContinue} 
                      className="w-full"
                      disabled={loading || inputType === 'unknown'}
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Please wait
                        </>
                      ) : (
                        'Continue'
                      )}
                    </Button>
                  </>
                )}

                {step === 'password' && (
                  <>
                    <div className="space-y-2">
                      <Label>Email</Label>
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <Mail className="w-4 h-4" />
                        <span>{inputValue}</span>
                        <Button variant="link" size="sm" onClick={resetForm} className="p-0 h-auto">
                          Change
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="password">Password</Label>
                      <Input
                        id="password"
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={loading}
                      />
                    </div>

                    {authMode === 'signin' && (
                      <Button
                        type="button"
                        variant="link"
                        size="sm"
                        onClick={handleForgotPassword}
                        disabled={loading}
                        className="p-0 h-auto"
                      >
                        Forgot password or first time here? Set a new password
                      </Button>
                    )}

                    {authMode === 'signup' && (
                      <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input
                          id="name"
                          type="text"
                          placeholder="Enter your full name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          disabled={loading}
                        />
                      </div>
                    )}

                    <div className="flex space-x-2">
                      <Button variant="outline" onClick={resetForm} className="flex-1">
                        Back
                      </Button>
                      <Button onClick={handleEmailAuth} className="flex-1" disabled={loading}>
                        {loading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Please wait
                          </>
                        ) : (
                          authMode === 'signin' ? 'Sign In' : 'Sign Up'
                        )}
                      </Button>
                    </div>
                  </>
                )}

                {step === 'details' && (
                  <>
                    <div className="space-y-2">
                      <Label>Phone Number</Label>
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <Phone className="w-4 h-4" />
                        <span>{formatPhoneNumber(inputValue)}</span>
                        <Button variant="link" size="sm" onClick={resetForm} className="p-0 h-auto">
                          Change
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="fullName">Full Name</Label>
                      <Input
                        id="fullName"
                        type="text"
                        placeholder="Enter your full name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        disabled={loading}
                      />
                    </div>

                    <div className="flex space-x-2">
                      <Button variant="outline" onClick={resetForm} className="flex-1">
                        Back
                      </Button>
                      <Button onClick={handleDetailsSubmit} className="flex-1" disabled={loading}>
                        Continue
                      </Button>
                    </div>
                  </>
                )}

                {step === 'verify-otp' && (
                  <>
                    <div className="space-y-2">
                      <Label>Phone Number</Label>
                      <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                        <Phone className="w-4 h-4" />
                        <span>{formatPhoneNumber(inputValue)}</span>
                        <Button variant="link" size="sm" onClick={resetForm} className="p-0 h-auto">
                          Change
                        </Button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Enter OTP</Label>
                      <p className="text-sm text-muted-foreground mb-2">
                        We've sent a 6-digit code to your phone
                      </p>
                      {demoMode && (
                        <div className="bg-primary/10 border border-primary/20 text-primary p-3 rounded-md text-sm mb-2">
                          🔐 <strong>Demo Mode:</strong> Use OTP <code className="bg-primary/20 px-1.5 py-0.5 rounded-sm">123456</code>
                        </div>
                      )}
                      <div className="flex justify-center">
                        <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                          <InputOTPGroup>
                            <InputOTPSlot index={0} />
                            <InputOTPSlot index={1} />
                            <InputOTPSlot index={2} />
                            <InputOTPSlot index={3} />
                            <InputOTPSlot index={4} />
                            <InputOTPSlot index={5} />
                          </InputOTPGroup>
                        </InputOTP>
                      </div>
                    </div>

                    <div className="flex space-x-2">
                      <Button variant="outline" onClick={resetForm} className="flex-1">
                        Back
                      </Button>
                      <Button onClick={handleVerifyOTP} className="flex-1" disabled={loading || otp.length !== 6}>
                        {loading ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Verifying
                          </>
                        ) : (
                          'Verify & Continue'
                        )}
                      </Button>
                    </div>
                  </>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign in or create an account | Mangal Hands" },
      { name: "description", content: "Sign in to Mangal Hands with your email or phone number to book and manage home services." },
      { property: "og:title", content: "Sign in or create an account | Mangal Hands" },
      { property: "og:description", content: "Sign in to Mangal Hands with your email or phone number to book and manage home services." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: UnifiedAuth,
});
