import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Train, AlertCircle, Loader2 } from "lucide-react";
import { motion } from "framer-motion";

export default function Login() {
  const [, setLocation] = useLocation();
  const { login, user, isLoading } = useAuth();
  
  const [email, setEmail] = useState("");
  const [passwort, setPasswort] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!isLoading && user) {
      setLocation("/");
    }
  }, [isLoading, user, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (user) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    
    if (!email || !passwort) {
      setErrorMsg("Bitte füllen Sie alle Felder aus.");
      return;
    }

    login.mutate(
      { email, passwort },
      {
        onSuccess: () => {
          setLocation("/");
        },
        onError: (err: unknown) => {
          const e = err as { data?: { error?: string }; message?: string };
          setErrorMsg(e?.data?.error ?? e?.message ?? "Anmeldung fehlgeschlagen. Bitte überprüfen Sie Ihre Daten.");
        }
      }
    );
  };

  return (
    <div className="min-h-screen w-full flex relative overflow-hidden bg-background">
      {/* Background Image Area */}
      <div className="hidden lg:block lg:w-1/2 relative">
        <div className="absolute inset-0 bg-primary/20 mix-blend-multiply z-10" />
        <div className="absolute inset-0 bg-gradient-to-r from-transparent to-background z-20" />
        <img 
          src={`${import.meta.env.BASE_URL}images/tram-bg.png`} 
          alt="Straßenbahn" 
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      {/* Form Area */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 relative z-30">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-md"
        >
          <div className="mb-10 flex flex-col items-center lg:items-start text-center lg:text-left">
            <div className="bg-primary/10 text-primary p-4 rounded-2xl inline-flex mb-6">
              <Train className="w-8 h-8" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-foreground tracking-tight mb-3">
              Willkommen bei <span className="text-primary">ULF Hernals</span>
            </h1>
            <p className="text-muted-foreground text-lg">
              Die digitale Schadensmeldung für Straßenbahnen.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {errorMsg && (
              <div className="p-4 bg-destructive/10 text-destructive rounded-xl flex items-start gap-3 border border-destructive/20">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <span className="text-sm font-medium">{errorMsg}</span>
              </div>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2 ml-1">E-Mail Adresse</label>
                <Input 
                  type="email" 
                  placeholder="max.mustermann@wienerlinien.at"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={login.isPending}
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-foreground mb-2 ml-1">Passwort</label>
                <Input 
                  type="password" 
                  placeholder="••••••••"
                  value={passwort}
                  onChange={(e) => setPasswort(e.target.value)}
                  disabled={login.isPending}
                />
              </div>
            </div>

            <Button 
              type="submit" 
              size="lg" 
              className="w-full text-lg"
              disabled={login.isPending}
            >
              {login.isPending ? (
                <>
                  <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  Anmelden...
                </>
              ) : "Anmelden"}
            </Button>
            
            <div className="text-center mt-8">
              <p className="text-muted-foreground text-sm">
                Noch keinen Account?{" "}
                <button 
                  type="button"
                  onClick={() => setLocation("/registrieren")}
                  className="text-primary font-semibold hover:underline decoration-2 underline-offset-4"
                >
                  Jetzt registrieren
                </button>
              </p>
            </div>
          </form>
        </motion.div>
      </div>
    </div>
  );
}
