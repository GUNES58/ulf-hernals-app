import React from "react";
import { Link } from "wouter";
import { Train, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 text-center">
      <div className="max-w-md space-y-6">
        <div className="bg-secondary w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
          <Train className="w-10 h-10 text-muted-foreground" />
        </div>
        <h1 className="text-4xl font-display font-bold text-foreground">Gleis nicht gefunden</h1>
        <p className="text-muted-foreground text-lg">
          Die gesuchte Seite existiert nicht oder wurde verschoben (Fehler 404).
        </p>
        <Link href="/" className="inline-block mt-8">
          <Button size="lg" className="w-full">
            <ArrowLeft className="w-5 h-5 mr-2" />
            Zurück zum Depot
          </Button>
        </Link>
      </div>
    </div>
  );
}
