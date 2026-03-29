import React, { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { Layout } from "@/components/layout";
import { MeldungForm } from "@/components/meldung-form";
import { MeldungList } from "@/components/meldung-list";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState<"neu" | "liste">("neu");

  useEffect(() => {
    if (!isLoading && !user) {
      setLocation("/login");
    }
  }, [isLoading, user, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4" />
          <p className="text-muted-foreground font-medium">Lade ULF Hernals...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <Layout>
      <div className="max-w-6xl mx-auto space-y-8">
        
        {/* Modern Tab Navigation */}
        <div className="flex p-1 bg-secondary rounded-xl md:w-fit mx-auto sm:mx-0 border border-border shadow-sm">
          <button
            onClick={() => setActiveTab("neu")}
            className={`flex-1 sm:w-48 py-2.5 text-sm font-bold rounded-lg transition-all ${
              activeTab === "neu" 
                ? "bg-white text-primary shadow-sm ring-1 ring-black/5" 
                : "text-muted-foreground hover:text-foreground hover:bg-black/5"
            }`}
          >
            Neue Meldung
          </button>
          <button
            onClick={() => setActiveTab("liste")}
            className={`flex-1 sm:w-48 py-2.5 text-sm font-bold rounded-lg transition-all ${
              activeTab === "liste" 
                ? "bg-white text-primary shadow-sm ring-1 ring-black/5" 
                : "text-muted-foreground hover:text-foreground hover:bg-black/5"
            }`}
          >
            Übersicht
          </button>
        </div>

        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === "neu" ? (
            <div className="max-w-3xl mx-auto">
              <MeldungForm onSuccess={() => setActiveTab("liste")} />
            </div>
          ) : (
            <MeldungList />
          )}
        </motion.div>
      </div>
    </Layout>
  );
}
