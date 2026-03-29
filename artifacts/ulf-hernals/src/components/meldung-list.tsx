import React, { useState } from "react";
import { format } from "date-fns";
import { de } from "date-fns/locale";
import { 
  CheckCircle2, 
  Clock, 
  Trash2, 
  ImageIcon, 
  MessageSquare, 
  Filter, 
  Train,
  ShieldAlert
} from "lucide-react";
import { useMeldungen, useUpdateMeldung, useDeleteMeldung } from "@/hooks/use-meldungen";
import { useAuth } from "@/hooks/use-auth";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import type { Meldung, ListMeldungenKategorie, ListMeldungenStatus, ListMeldungenParams, PortalEintrag } from "@workspace/api-client-react";
import { cn } from "@/lib/utils";

export function MeldungList() {
  const { isAdmin } = useAuth();
  const [zugFilter, setZugFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [katFilter, setKatFilter] = useState("");
  const [vonFilter, setVonFilter] = useState("");
  const [bisFilter, setBisFilter] = useState("");

  const queryParams: ListMeldungenParams = {};
  if (zugFilter) queryParams.zugnummer = zugFilter;
  if (statusFilter) queryParams.status = statusFilter as ListMeldungenStatus;
  if (katFilter) queryParams.kategorie = katFilter as ListMeldungenKategorie;
  if (vonFilter) queryParams.von = vonFilter;
  if (bisFilter) queryParams.bis = bisFilter;

  const hasFilters = Object.keys(queryParams).length > 0;

  const { data: meldungen, isLoading } = useMeldungen(hasFilters ? queryParams : undefined);

  const updateMutation = useUpdateMeldung();
  const deleteMutation = useDeleteMeldung();

  const toggleStatus = (m: Meldung) => {
    if (!isAdmin) return;
    const newStatus = m.status === "offen" ? "erledigt" : "offen";
    updateMutation.mutate({ id: m.id, data: { status: newStatus } });
  };

  const handleDelete = (id: number) => {
    if (!isAdmin) return;
    if (confirm("Möchten Sie diesen Eintrag wirklich löschen?")) {
      deleteMutation.mutate(id);
    }
  };

  const renderPortals = (portale: PortalEintrag[]) => {
    return portale.map((p: PortalEintrag) => {
      const sides: string[] = [];
      if (p.tuerseite) sides.push("Tür");
      if (p.fensterseite) sides.push("Fenster");
      return (
        <span key={p.portal} className="inline-flex items-center gap-1 bg-secondary text-secondary-foreground text-xs font-bold px-2 py-1 rounded-md border">
          P{p.portal} <span className="font-normal opacity-70">({sides.join("+")})</span>
        </span>
      );
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Filter className="w-5 h-5 text-primary" />
          Übersicht & Filter
        </h2>
        
        <div className="flex flex-wrap gap-2">
          <Input 
            placeholder="Zugnummer..." 
            value={zugFilter}
            onChange={(e) => setZugFilter(e.target.value)}
            className="w-full sm:w-32 h-10 bg-card"
          />
          <select 
            className="h-10 rounded-xl border-2 border-border bg-card px-3 text-sm focus:border-primary outline-none"
            value={katFilter}
            onChange={(e) => setKatFilter(e.target.value)}
          >
            <option value="">Alle Kategorien</option>
            <option value="ulf">ULF (1-100)</option>
            <option value="normal">Normal (101-699, 799+)</option>
            <option value="sonder">Sonder (805)</option>
          </select>
          <select 
            className="h-10 rounded-xl border-2 border-border bg-card px-3 text-sm focus:border-primary outline-none"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">Alle Status</option>
            <option value="offen">Offen</option>
            <option value="erledigt">Erledigt</option>
          </select>
          <div className="flex items-center gap-1">
            <label className="text-xs text-muted-foreground font-medium">Von:</label>
            <Input 
              type="date"
              value={vonFilter}
              onChange={(e) => setVonFilter(e.target.value)}
              className="h-10 bg-card w-36"
            />
          </div>
          <div className="flex items-center gap-1">
            <label className="text-xs text-muted-foreground font-medium">Bis:</label>
            <Input 
              type="date"
              value={bisFilter}
              onChange={(e) => setBisFilter(e.target.value)}
              className="h-10 bg-card w-36"
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="py-20 text-center text-muted-foreground animate-pulse">
          Lade Meldungen...
        </div>
      ) : !meldungen || meldungen.length === 0 ? (
        <div className="bg-card border-2 border-dashed border-border rounded-2xl py-16 text-center text-muted-foreground">
          <div className="bg-secondary w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 opacity-50" />
          </div>
          <p className="text-lg font-medium text-foreground">Keine Meldungen gefunden</p>
          <p className="text-sm mt-1">Passen Sie ggf. die Filter an.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {meldungen.map((m) => (
            <div 
              key={m.id} 
              className={cn(
                "bg-card rounded-2xl border p-5 premium-shadow flex flex-col transition-colors relative overflow-hidden",
                m.status === "erledigt" ? "border-green-200 bg-green-50/50 opacity-80" : "border-border"
              )}
            >
              {/* Status Band */}
              <div className={cn(
                "absolute top-0 left-0 w-1.5 h-full",
                m.status === "erledigt" ? "bg-green-600" : "bg-amber-500"
              )} />

              <div className="flex justify-between items-start mb-4 pl-2">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-black text-2xl tracking-tight flex items-center gap-1">
                      <Train className="w-5 h-5 text-muted-foreground" />
                      {m.zugnummer}
                    </span>
                    <Badge variant="outline" className="uppercase tracking-wider text-[10px]">{m.kategorie}</Badge>
                  </div>
                  <p className="text-sm font-semibold text-foreground/80 flex items-center gap-1">
                    <ShieldAlert className="w-4 h-4 text-primary" />
                    Motorgetriebe undicht
                  </p>
                </div>
                
                <Badge variant={m.status === "erledigt" ? "success" : "warning"} className="uppercase tracking-wider text-[10px] px-2 py-1">
                  {m.status}
                </Badge>
              </div>

              <div className="space-y-4 flex-1 pl-2">
                <div className="flex flex-wrap gap-1.5">
                  {renderPortals(m.portale)}
                </div>

                {(m.kommentar || m.fotoUrl) && (
                  <div className="bg-secondary/50 rounded-xl p-3 text-sm space-y-2 border border-border/50">
                    {m.kommentar && (
                      <p className="text-foreground/80 flex items-start gap-2">
                        <MessageSquare className="w-4 h-4 mt-0.5 shrink-0 opacity-50" />
                        <span>"{m.kommentar}"</span>
                      </p>
                    )}
                    {m.fotoUrl && (
                      <a href={m.fotoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-primary hover:underline font-medium">
                        <ImageIcon className="w-4 h-4" /> Foto ansehen
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-border flex items-end justify-between pl-2">
                <div>
                  <p className="text-xs font-semibold text-foreground">{m.erstelltVonName}</p>
                  <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3" />
                    {format(new Date(m.erstelltAm), "dd.MM.yyyy HH:mm", { locale: de })}
                  </p>
                </div>

                {isAdmin && (
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant={m.status === "erledigt" ? "outline" : "secondary"}
                      onClick={() => toggleStatus(m)}
                      disabled={updateMutation.isPending}
                      className="h-8 text-xs px-3"
                    >
                      {m.status === "erledigt" ? "Wieder öffnen" : "Als erledigt markieren"}
                    </Button>
                    <Button 
                      size="icon" 
                      variant="destructive" 
                      onClick={() => handleDelete(m.id)}
                      disabled={deleteMutation.isPending}
                      className="h-8 w-8"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
