import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { LogOut, Sparkles, Trash2, Loader2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ReviewForm from "./ReviewForm";
import ReviewsSection from "./ReviewsSection";

interface Logo {
  id: string;
  brand_name: string;
  slogan: string;
  description: string;
  logo_type: string;
  image_url: string;
  created_at: string;
}

const logoTypes = [
  { value: "minimal", label: "Minimal" },
  { value: "modern", label: "Modern" },
  { value: "creative", label: "Creative" },
  { value: "technical", label: "Technical" },
  { value: "bold", label: "Bold" },
];

const Dashboard = () => {
  const [user, setUser] = useState<User | null>(null);
  const [logos, setLogos] = useState<Logo[]>([]);
  const [loading, setLoading] = useState(false);
  const [brandName, setBrandName] = useState("");
  const [slogan, setSlogan] = useState("");
  const [description, setDescription] = useState("");
  const [logoType, setLogoType] = useState("");
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        loadLogos(session.user.id);
      } else {
        navigate("/");
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setUser(session.user);
          loadLogos(session.user.id);
        } else {
          navigate("/");
        }
      }
    );

    return () => subscription.unsubscribe();
  }, [navigate]);

  const loadLogos = async (userId: string) => {
    const { data, error } = await supabase
      .from("logos")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      toast({
        title: "Error loading logos",
        description: error.message,
        variant: "destructive",
      });
    } else {
      setLogos(data || []);
    }
  };

  const handleGenerateLogo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke("generate-logo", {
        body: {
          brandName,
          slogan,
          description,
          logoType,
        },
      });

      if (error) throw error;

      if (data?.error) {
        throw new Error(data.error);
      }

      toast({
        title: "Logo generated!",
        description: "Your logo has been created successfully.",
      });

      // Reload logos
      loadLogos(user.id);

      // Reset form
      setBrandName("");
      setSlogan("");
      setDescription("");
      setLogoType("");
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to generate logo",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteLogo = async (logoId: string) => {
    const { error } = await supabase.from("logos").delete().eq("id", logoId);

    if (error) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Logo deleted",
        description: "Logo removed successfully.",
      });
      setLogos(logos.filter((logo) => logo.id !== logoId));
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
        {/* Animated background elements */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/20 rounded-full blur-3xl animate-pulse delay-1000" />
          <div className="absolute top-1/2 left-1/2 w-96 h-96 bg-secondary/20 rounded-full blur-3xl animate-pulse delay-500" />
        </div>

        <div className="max-w-4xl mx-auto text-center space-y-8 relative z-10">
          {/* Logo Icon */}
          <div className="flex justify-center mb-6">
            <div className="p-6 rounded-3xl bg-gradient-to-br from-primary to-accent animate-glow">
              <Sparkles className="w-16 h-16 text-white" />
            </div>
          </div>

          {/* Main Heading */}
          <h1 className="text-5xl md:text-7xl font-bold gradient-text">
            Welcome to Logomator
          </h1>
          
          <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
            Create stunning, professional logos in seconds with the power of AI
          </p>

          {/* Sign Out Button */}
          <div className="flex justify-center pt-4">
            <Button
              variant="outline"
              onClick={handleSignOut}
              className="glass-effect"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>

          {/* Scroll Down Indicator */}
          <div className="pt-8">
            <p className="text-sm text-muted-foreground animate-pulse">
              Scroll down to create your logo ↓
            </p>
          </div>
        </div>
      </section>

      {/* Main Dashboard Content */}
      <div className="p-6 relative overflow-hidden">
        {/* Background effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
        </div>

        <div className="max-w-7xl mx-auto relative z-10">
        <Tabs defaultValue="generator" className="w-full">
          <TabsList className="glass-effect w-full grid grid-cols-2 mb-8">
            <TabsTrigger value="generator">Logo Generator</TabsTrigger>
            <TabsTrigger value="review">Leave Review</TabsTrigger>
          </TabsList>

          <TabsContent value="generator" className="space-y-8">
            {/* Generator Form */}
            <Card className="glass-effect p-6">
              <h2 className="text-2xl font-semibold mb-4 gradient-text">
                Generate New Logo
              </h2>
              <form onSubmit={handleGenerateLogo} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="brandName">Brand Name *</Label>
                    <Input
                      id="brandName"
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      placeholder="Enter your brand name"
                      required
                      className="glass-effect"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="logoType">Logo Type *</Label>
                    <Select value={logoType} onValueChange={setLogoType} required>
                      <SelectTrigger className="glass-effect">
                        <SelectValue placeholder="Select logo type" />
                      </SelectTrigger>
                      <SelectContent>
                        {logoTypes.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="slogan">Slogan (Optional)</Label>
                  <Input
                    id="slogan"
                    value={slogan}
                    onChange={(e) => setSlogan(e.target.value)}
                    placeholder="Your brand's tagline"
                    className="glass-effect"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description (Optional)</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe your brand, industry, or specific ideas for the logo"
                    className="glass-effect min-h-[100px]"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={loading || !brandName || !logoType}
                  className="w-full bg-gradient-to-r from-primary via-accent to-secondary hover:opacity-90 transition-opacity"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Generating your logo...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate Logo
                    </>
                  )}
                </Button>
              </form>
            </Card>

            {/* Logo Gallery */}
            <div>
              <h2 className="text-2xl font-semibold mb-4 gradient-text">
                Your Logos
              </h2>
              {logos.length === 0 ? (
                <Card className="glass-effect p-12 text-center">
                  <Sparkles className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">
                    No logos yet. Create your first logo above!
                  </p>
                </Card>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {logos.map((logo) => (
                    <Card
                      key={logo.id}
                      className="glass-effect overflow-hidden group hover:scale-105 transition-transform"
                    >
                      <div className="aspect-square bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center p-8">
                        <img
                          src={logo.image_url}
                          alt={logo.brand_name}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="p-4">
                        <h3 className="font-semibold text-lg mb-1">
                          {logo.brand_name}
                        </h3>
                        {logo.slogan && (
                          <p className="text-sm text-muted-foreground mb-2">
                            "{logo.slogan}"
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground mb-3">
                          Type: {logoTypes.find((t) => t.value === logo.logo_type)?.label}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteLogo(logo.id)}
                          className="w-full glass-effect hover:bg-destructive/20"
                        >
                          <Trash2 className="w-3 h-3 mr-2" />
                          Delete
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="review">
            <ReviewForm />
          </TabsContent>
        </Tabs>
        
        {/* Reviews Section */}
        <div className="py-16 px-4 relative overflow-hidden mt-16">
          <div className="absolute inset-0 bg-gradient-to-b from-background/50 to-background pointer-events-none" />
          
          <div className="max-w-6xl mx-auto relative z-10">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold gradient-text mb-2 flex items-center justify-center gap-2">
                <Sparkles className="w-6 h-6" />
                What Our Users Say
              </h2>
              <p className="text-muted-foreground">
                Hear from creators who've used Logomator
              </p>
            </div>
            
            <ReviewsSection />
          </div>
        </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;