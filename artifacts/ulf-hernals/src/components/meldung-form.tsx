import React, { useState, useRef } from "react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { TrainSelector } from "./train-selector";
import { AlertCircle, Camera, Check, UploadCloud, X, Loader2, Train } from "lucide-react";
import { useCreateMeldung, useUploadFoto } from "@/hooks/use-meldungen";
import { motion, AnimatePresence } from "framer-motion";
import type { PortalEintrag, CreateMeldungBodyKategorie } from "@workspace/api-client-react";

interface MeldungFormProps {
  onSuccess: () => void;
}

export function MeldungForm({ onSuccess }: MeldungFormProps) {
  const createMutation = useCreateMeldung();
  const uploadMutation = useUploadFoto();
  
  const [train, setTrain] = useState<{ zugnummer: string; kategorie: CreateMeldungBodyKategorie } | null>(null);
  const [selectedPortals, setSelectedPortals] = useState<number[]>([]);
  const [portalDetails, setPortalDetails] = useState<Record<number, { tuerseite: boolean; fensterseite: boolean }>>({});
  const [kommentar, setKommentar] = useState("");
  const [foto, setFoto] = useState<File | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const togglePortal = (p: number) => {
    if (selectedPortals.includes(p)) {
      setSelectedPortals(prev => prev.filter(x => x !== p));
      const newDetails = { ...portalDetails };
      delete newDetails[p];
      setPortalDetails(newDetails);
    } else {
      setSelectedPortals(prev => [...prev, p].sort());
      setPortalDetails(prev => ({ ...prev, [p]: { tuerseite: false, fensterseite: false } }));
    }
  };

  const toggleSide = (p: number, side: 'tuerseite' | 'fensterseite') => {
    setPortalDetails(prev => ({
      ...prev,
      [p]: {
        ...prev[p],
        [side]: !prev[p]?.[side]
      }
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setFoto(file);
      const reader = new FileReader();
      reader.onload = (e) => setFotoPreview(e.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const removeFoto = () => {
    setFoto(null);
    setFotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!train) {
      setError("Bitte wählen Sie einen Zug aus.");
      return;
    }
    if (selectedPortals.length === 0) {
      setError("Bitte wählen Sie mindestens ein Portal aus.");
      return;
    }

    // Verify each selected portal has at least one side selected
    const invalidPortals = selectedPortals.filter(p => !portalDetails[p].tuerseite && !portalDetails[p].fensterseite);
    if (invalidPortals.length > 0) {
      setError(`Bitte wählen Sie bei Portal ${invalidPortals.join(", ")} eine Seite aus (Tür oder Fenster).`);
      return;
    }

    try {
      let fotoUrl = null;
      if (foto) {
        const uploadRes = await uploadMutation.mutateAsync({ foto });
        fotoUrl = uploadRes.url;
      }

      const portale: PortalEintrag[] = selectedPortals.map(p => ({
        portal: p,
        tuerseite: portalDetails[p].tuerseite,
        fensterseite: portalDetails[p].fensterseite
      }));

      await createMutation.mutateAsync({
        zugnummer: train.zugnummer,
        kategorie: train.kategorie,
        portale,
        kommentar: kommentar || null,
        fotoUrl
      });

      // Reset form on success
      setTrain(null);
      setSelectedPortals([]);
      setPortalDetails({});
      setKommentar("");
      removeFoto();
      onSuccess();

    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Fehler beim Erstellen der Meldung.";
      setError(msg);
    }
  };

  const isPending = createMutation.isPending || uploadMutation.isPending;

  return (
    <form onSubmit={handleSubmit} className="bg-card rounded-2xl premium-shadow border border-border p-5 sm:p-8">
      <div className="flex items-center gap-3 mb-8 pb-4 border-b border-border/50">
        <div className="bg-primary/10 p-2.5 rounded-xl text-primary">
          <AlertCircle className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-2xl font-bold text-foreground font-display">Neue Schadensmeldung</h2>
          <p className="text-muted-foreground text-sm">Fehler: <strong className="text-foreground">Motorgetriebe undicht</strong></p>
        </div>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-destructive/10 text-destructive rounded-xl flex items-start gap-3 border border-destructive/20 animate-in slide-in-from-top-2">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      <div className="space-y-8">
        {/* Zug Auswahl */}
        <div>
          <label className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3">
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs">1</span>
            Zug auswählen
          </label>
          <TrainSelector value={train} onChange={setTrain} />
        </div>

        {/* Portal Auswahl */}
        <div>
          <label className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3">
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs">2</span>
            Welches Portal ist betroffen? (Mehrfachauswahl möglich)
          </label>
          
          <div className="flex flex-wrap gap-3 mb-4">
            {[2, 3, 4, 5].map(p => {
              const isSelected = selectedPortals.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePortal(p)}
                  className={`
                    h-14 px-6 rounded-xl font-bold text-lg border-2 transition-all active:scale-95
                    ${isSelected 
                      ? "bg-primary border-primary text-primary-foreground shadow-md" 
                      : "bg-background border-border text-foreground hover:border-primary/50 hover:bg-secondary"}
                  `}
                >
                  Portal {p}
                </button>
              );
            })}
          </div>

          <AnimatePresence>
            {selectedPortals.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-3 overflow-hidden"
              >
                {selectedPortals.map(p => (
                  <motion.div 
                    key={p}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-secondary/40 border border-border p-4 rounded-xl"
                  >
                    <h4 className="font-bold text-foreground mb-3 flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      Details für Portal {p}
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => toggleSide(p, 'tuerseite')}
                        className={`
                          flex items-center justify-between p-3 rounded-lg border-2 transition-all
                          ${portalDetails[p]?.tuerseite ? "border-primary bg-primary/5 text-primary" : "border-border bg-background text-muted-foreground hover:border-primary/30"}
                        `}
                      >
                        <span className="font-semibold">Türseite</span>
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center ${portalDetails[p]?.tuerseite ? "bg-primary border-primary" : "border-muted-foreground/50"}`}>
                          {portalDetails[p]?.tuerseite && <Check className="w-3.5 h-3.5 text-white" />}
                        </div>
                      </button>
                      
                      <button
                        type="button"
                        onClick={() => toggleSide(p, 'fensterseite')}
                        className={`
                          flex items-center justify-between p-3 rounded-lg border-2 transition-all
                          ${portalDetails[p]?.fensterseite ? "border-primary bg-primary/5 text-primary" : "border-border bg-background text-muted-foreground hover:border-primary/30"}
                        `}
                      >
                        <span className="font-semibold">Fensterseite</span>
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center ${portalDetails[p]?.fensterseite ? "bg-primary border-primary" : "border-muted-foreground/50"}`}>
                          {portalDetails[p]?.fensterseite && <Check className="w-3.5 h-3.5 text-white" />}
                        </div>
                      </button>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Optional: Foto */}
        <div>
          <label className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3">
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-secondary text-muted-foreground text-xs">3</span>
            Foto anhängen (optional)
          </label>
          
          <input 
            type="file" 
            accept="image/*" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleFileChange}
          />

          {!fotoPreview ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center justify-center text-muted-foreground hover:border-primary/50 hover:bg-secondary/30 transition-colors group"
            >
              <div className="bg-secondary p-3 rounded-full mb-3 group-hover:scale-110 transition-transform">
                <Camera className="w-6 h-6" />
              </div>
              <span className="font-semibold text-foreground">Foto aufnehmen oder hochladen</span>
              <span className="text-xs mt-1">Nur Bilddateien (JPG, PNG)</span>
            </button>
          ) : (
            <div className="relative rounded-xl overflow-hidden border border-border inline-block group">
              <img src={fotoPreview} alt="Preview" className="h-40 w-auto object-cover" />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Button type="button" variant="destructive" size="sm" onClick={removeFoto}>
                  <X className="w-4 h-4 mr-2" /> Foto entfernen
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Optional: Kommentar */}
        <div>
          <label className="flex items-center gap-2 text-sm font-semibold text-foreground mb-3">
            <span className="flex items-center justify-center w-6 h-6 rounded-full bg-secondary text-muted-foreground text-xs">4</span>
            Kommentar (optional)
          </label>
          <Textarea 
            placeholder="Zusätzliche Infos zum Schaden..."
            value={kommentar}
            onChange={(e) => setKommentar(e.target.value)}
          />
        </div>

        {/* Submit */}
        <div className="pt-4 mt-8 border-t border-border/50">
          <Button 
            type="submit" 
            size="lg" 
            className="w-full text-lg shadow-xl shadow-primary/20"
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Speichern...
              </>
            ) : (
              <>
                <UploadCloud className="w-5 h-5 mr-2" />
                Schadensmeldung absenden
              </>
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
