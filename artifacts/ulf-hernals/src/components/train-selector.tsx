import React, { useState, useMemo, useRef, useEffect } from "react";
import { Search, ChevronDown, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { CreateMeldungBodyKategorie } from "@workspace/api-client-react/src/generated/api.schemas";

// Generate all possible trains
const generateTrains = () => {
  const trains: { id: string; num: string; label: string; kat: CreateMeldungBodyKategorie }[] = [];
  
  // ULF (1-100)
  for (let i = 1; i <= 100; i++) {
    trains.push({ id: `ulf-${i}`, num: `${i}`, label: `ULF ${i}`, kat: "ulf" });
  }
  // Normal (101-699)
  for (let i = 101; i <= 699; i++) {
    trains.push({ id: `n-${i}`, num: `${i}`, label: `${i}`, kat: "normal" });
  }
  // Höher (799-999 excluding 805)
  for (let i = 799; i <= 999; i++) {
    if (i === 805) continue;
    trains.push({ id: `n-${i}`, num: `${i}`, label: `${i}`, kat: "normal" });
  }
  // Sonder 805
  trains.push({ id: `s-805`, num: `805`, label: `Sonder 805`, kat: "sonder" });

  return trains;
};

const allTrains = generateTrains();

interface TrainSelectorProps {
  value: { zugnummer: string; kategorie: CreateMeldungBodyKategorie } | null;
  onChange: (val: { zugnummer: string; kategorie: CreateMeldungBodyKategorie } | null) => void;
  error?: boolean;
}

export function TrainSelector({ value, onChange, error }: TrainSelectorProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredTrains = useMemo(() => {
    if (!search) return allTrains.slice(0, 100); // Only show first 100 for perf if empty
    const s = search.toLowerCase();
    return allTrains.filter(t => t.label.toLowerCase().includes(s)).slice(0, 50);
  }, [search]);

  const selectedTrain = value ? allTrains.find(t => t.num === value.zugnummer && t.kat === value.kategorie) : null;

  return (
    <div className="relative w-full" ref={ref}>
      <div 
        onClick={() => setOpen(!open)}
        className={cn(
          "flex h-12 w-full items-center justify-between rounded-xl border-2 bg-background px-4 py-2 text-sm cursor-pointer transition-all",
          open ? "border-primary ring-4 ring-primary/10" : "border-border hover:border-border/80",
          error && "border-destructive ring-destructive/10",
          !selectedTrain && "text-muted-foreground"
        )}
      >
        <span>{selectedTrain ? selectedTrain.label : "Zug suchen oder auswählen..."}</span>
        <ChevronDown className="h-4 w-4 opacity-50" />
      </div>

      {open && (
        <div className="absolute z-50 mt-2 w-full rounded-xl border border-border bg-card shadow-xl overflow-hidden animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center border-b border-border px-3">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <input
              autoFocus
              className="flex h-11 w-full bg-transparent px-3 py-2 text-sm outline-none placeholder:text-muted-foreground"
              placeholder="Zugnummer eingeben..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="max-h-60 overflow-y-auto p-1">
            {filteredTrains.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">
                Kein Zug gefunden.
              </div>
            ) : (
              filteredTrains.map((train) => (
                <div
                  key={train.id}
                  onClick={() => {
                    onChange({ zugnummer: train.num, kategorie: train.kat });
                    setOpen(false);
                    setSearch("");
                  }}
                  className={cn(
                    "relative flex cursor-pointer select-none items-center rounded-lg px-3 py-2.5 text-sm outline-none transition-colors hover:bg-secondary hover:text-secondary-foreground",
                    selectedTrain?.id === train.id ? "bg-primary/10 text-primary font-medium" : ""
                  )}
                >
                  <span className="flex-1">{train.label}</span>
                  {selectedTrain?.id === train.id && (
                    <Check className="h-4 w-4 text-primary" />
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
