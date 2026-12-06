"use client";

import { useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { FormularioDeTarefa } from "@/app/app/tasks/_components/FormularioDeTarefa";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePermission, useUser } from "@/hooks/auth/AuthProvider";
import { useT } from "@/hooks/i18n/useT";
import { useEditLead } from "@/hooks/kanban/useUpdateLead";
import { useTasks } from "@/hooks/tasks/useTasks";
import type { NovaTarefa } from "@/lib/tarefas/tipos";
import type { Lead } from "@/lib/types/leads";
import { ArrowRight, ListChecks, Note, Phone, WhatsappLogo } from "@/lib/ui/icons";
import { cn } from "@/lib/utils";

export interface EtapaDestinoSimples {
  id: string;
  name: string;
  position?: number;
  archived_at?: string | null;
}

interface BotoesRapidosDoNegocioProps {
  lead: Lead;
  pipelineId: string;
  variante: "card" | "dossie";
  etapas?: EtapaDestinoSimples[];
  onMoverPara?: (lead: Lead, stageId: string) => void;
  onMudarEtapa?: (stageId: string) => void;
  somenteLeitura?: boolean;
}

function apenasDigitos(telefone: string | null | undefined): string {
  return (telefone ?? "").replace(/\D/g, "");
}

export function BotoesRapidosDoNegocio({
  lead,
  pipelineId,
  variante,
  etapas,
  onMoverPara,
  onMudarEtapa,
  somenteLeitura = false,
}: BotoesRapidosDoNegocioProps) {
  const t = useT();
  const router = useRouter();
  const usuario = useUser();
  const podeMover = usePermission("pipeline.move_card");
  const editMutation = useEditLead(pipelineId);

  const [tarefaAberta, setTarefaAberta] = useState(false);
  const [tarefaKey, setTarefaKey] = useState(0);
  const [notaAberta, setNotaAberta] = useState(false);
  const [textoNota, setTextoNota] = useState("");

  const { criarTarefa } = useTasks({ lead_id: lead.id }, { enabled: tarefaAberta });

  const telefoneDigitos = apenasDigitos(lead.contact_phone);
  const conversaId = lead.conversa?.id ?? null;
  const temWhatsapp = Boolean(conversaId || telefoneDigitos);
  const temTelefone = Boolean(telefoneDigitos);

  const destinos = (etapas ?? [])
    .filter((e) => !e.archived_at && e.id !== lead.stage_id)
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0));

  const podeTrocarEtapa =
    !somenteLeitura && podeMover && destinos.length > 0 && Boolean(onMoverPara || onMudarEtapa);

  const abrirWhatsapp = () => {
    if (conversaId) {
      router.push(`/app/inbox?id=${conversaId}`);
      return;
    }
    if (telefoneDigitos) {
      window.open(`https://wa.me/${telefoneDigitos}`, "_blank", "noopener,noreferrer");
    }
  };

  const ligar = () => {
    if (!telefoneDigitos) return;
    window.location.href = `tel:+${telefoneDigitos}`;
  };

  const abrirTarefa = () => {
    if (somenteLeitura || !podeMover) return;
    setTarefaKey((k) => k + 1);
    setTarefaAberta(true);
  };

  const salvarTarefa = async (entrada: NovaTarefa) => {
    await criarTarefa(entrada);
    toast.success(t("Tarefa criada."));
  };

  const abrirNota = () => {
    if (somenteLeitura || !podeMover) return;
    setTextoNota("");
    setNotaAberta(true);
  };

  const salvarNota = () => {
    const limpa = textoNota.trim();
    if (!limpa) return;
    const carimbo = new Date().toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
    const anterior = (lead.description ?? "").trim();
    const combinada = anterior ? `${anterior}\n[${carimbo}] ${limpa}` : `[${carimbo}] ${limpa}`;
    editMutation.mutate(
      { leadId: lead.id, patch: { description: combinada.slice(0, 2000) } },
      {
        onSuccess: () => {
          toast.success(t("Anotação salva."));
          setNotaAberta(false);
          setTextoNota("");
        },
      },
    );
  };

  const moverEtapa = (stageId: string) => {
    if (onMoverPara) {
      onMoverPara(lead, stageId);
      return;
    }
    onMudarEtapa?.(stageId);
  };

  const parar = (e: MouseEvent) => {
    e.stopPropagation();
  };

  const ehDossie = variante === "dossie";
  const botaoBase = cn(
    "cursor-pointer transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
    "disabled:cursor-not-allowed disabled:opacity-35",
    ehDossie && "flex flex-col items-center gap-1",
  );
  const circuloBase = cn(
    "inline-flex items-center justify-center rounded-full transition-transform active:scale-95",
    ehDossie ? "h-10 w-10 shadow-xs" : "h-7 w-7",
  );
  const circuloMarinho = cn(
    circuloBase,
    "bg-[#081830] text-white hover:bg-[#132b4d] dark:bg-[#1d3a5f] dark:text-[#f8fafc] dark:hover:bg-[#274b78]",
  );
  const circuloWhatsapp = cn(
    circuloBase,
    "bg-[#199f94] text-white hover:bg-[#14857c] dark:bg-[#22b8ac] dark:text-[#061822] dark:hover:bg-[#2ecfc2]",
  );
  const iconeSize = ehDossie ? 18 : 14;

  return (
    <span className="contents" onClick={parar} onPointerDown={parar}>
      <div
        className={cn(
          ehDossie
            ? "flex items-center justify-around gap-2 border-b border-border py-3"
            : "mt-2 flex items-center justify-between gap-1.5 border-t border-border/60 pt-2",
        )}
        data-testid={`botoes-rapidos-${variante}`}
      >
        <button
          type="button"
          disabled={!temWhatsapp}
          onClick={abrirWhatsapp}
          title={temWhatsapp ? t("Abrir WhatsApp") : t("Sem telefone ou conversa")}
          aria-label={t("WhatsApp")}
          className={botaoBase}
        >
          <span className={circuloWhatsapp}>
            <WhatsappLogo size={iconeSize} weight="fill" aria-hidden />
          </span>
          {ehDossie && <span className="text-[11px] font-medium text-text-muted">WhatsApp</span>}
        </button>

        <button
          type="button"
          disabled={!temTelefone}
          onClick={ligar}
          title={temTelefone ? `${t("Ligar")}: ${lead.contact_phone}` : t("Sem telefone")}
          aria-label={t("Ligar")}
          className={botaoBase}
        >
          <span className={circuloMarinho}>
            <Phone size={iconeSize} weight="fill" aria-hidden />
          </span>
          {ehDossie && <span className="text-[11px] font-medium text-text-muted">{t("Ligar")}</span>}
        </button>

        <button
          type="button"
          disabled={somenteLeitura || !podeMover}
          onClick={abrirTarefa}
          title={t("Nova tarefa")}
          aria-label={t("Tarefa")}
          className={botaoBase}
        >
          <span className={circuloMarinho}>
            <ListChecks size={iconeSize} weight="bold" aria-hidden />
          </span>
          {ehDossie && <span className="text-[11px] font-medium text-text-muted">{t("Tarefa")}</span>}
        </button>

        <button
          type="button"
          disabled={somenteLeitura || !podeMover}
          onClick={abrirNota}
          title={t("Nova anotação")}
          aria-label={t("Anotação")}
          className={botaoBase}
        >
          <span className={circuloMarinho}>
            <Note size={iconeSize} weight="bold" aria-hidden />
          </span>
          {ehDossie && (
            <span className="text-[11px] font-medium text-text-muted">{t("Anotação")}</span>
          )}
        </button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              disabled={!podeTrocarEtapa}
              title={t("Mover etapa")}
              aria-label={t("Etapa")}
              className={botaoBase}
            >
              <span className={circuloMarinho}>
                <ArrowRight size={iconeSize} weight="bold" aria-hidden />
              </span>
              {ehDossie && (
                <span className="text-[11px] font-medium text-text-muted">{t("Etapa")}</span>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={parar}>
            <DropdownMenuLabel>{t("Mover para…")}</DropdownMenuLabel>
            {destinos.map((etapa) => (
              <DropdownMenuItem key={etapa.id} onSelect={() => moverEtapa(etapa.id)}>
                {etapa.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {tarefaAberta && (
        <FormularioDeTarefa
          key={tarefaKey}
          aberto={tarefaAberta}
          aoMudarAbertura={setTarefaAberta}
          tarefa={null}
          aoSalvar={salvarTarefa}
          leadId={lead.id}
          contactId={lead.contact_id}
          responsavelPadrao={usuario.id}
        />
      )}

      <Dialog open={notaAberta} onOpenChange={setNotaAberta}>
        <DialogContent className="sm:max-w-md" onClick={parar}>
          <DialogHeader>
            <DialogTitle>
              {t("Nova anotação")} · {lead.title}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <textarea
              value={textoNota}
              onChange={(e) => setTextoNota(e.target.value)}
              rows={4}
              maxLength={1000}
              placeholder={t("Escreva a anotação sobre este negócio…")}
              className="w-full rounded-md border border-border bg-bg px-3 py-2 text-sm text-text placeholder:text-text-muted focus:border-accent focus:outline-hidden"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={() => setNotaAberta(false)}>
              {t("Cancelar")}
            </Button>
            <Button
              type="button"
              disabled={!textoNota.trim() || editMutation.isPending}
              onClick={salvarNota}
            >
              {t("Salvar anotação")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </span>
  );
}
