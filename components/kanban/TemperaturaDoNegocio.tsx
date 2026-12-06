"use client";

import type { MouseEvent } from "react";
import { useEditLead } from "@/hooks/kanban/useUpdateLead";
import { usePermission } from "@/hooks/auth/AuthProvider";
import { useT } from "@/hooks/i18n/useT";
import type { Lead } from "@/lib/types/leads";
import { Fire, Sun, Tag } from "@/lib/ui/icons";
import { cn } from "@/lib/utils";

const TEMPERATURAS = [
  {
    key: "quente",
    label: "Quente",
    Icon: Fire,
    activeClass: "bg-[#e53935] text-white border-[#e53935] shadow-xs",
    inactiveClass:
      "bg-[#fef2f2] text-[#b91c1c] border-[#fecaca] hover:bg-[#fee2e2] dark:bg-[#3b151a] dark:text-[#fca5a5] dark:border-[#7f1d1d]",
  },
  {
    key: "morno",
    label: "Morno",
    Icon: Sun,
    activeClass: "bg-[#f59e0b] text-white border-[#f59e0b] shadow-xs",
    inactiveClass:
      "bg-[#fffbeb] text-[#b45309] border-[#fde68a] hover:bg-[#fef3c7] dark:bg-[#3b290d] dark:text-[#fcd34d] dark:border-[#78350f]",
  },
  {
    key: "frio",
    label: "Frio",
    Icon: Tag,
    activeClass: "bg-[#199f94] text-white border-[#199f94] shadow-xs",
    inactiveClass:
      "bg-[#f0fdfa] text-[#0f766e] border-[#99f6e4] hover:bg-[#ccfbf1] dark:bg-[#0e3233] dark:text-[#5eead4] dark:border-[#115e59]",
  },
] as const;

const TEMP_KEYS = new Set<string>(TEMPERATURAS.map((item) => item.key));

interface TemperaturaDoNegocioProps {
  lead: Lead;
  pipelineId: string;
  somenteLeitura?: boolean;
  className?: string;
}

export function TemperaturaDoNegocio({
  lead,
  pipelineId,
  somenteLeitura = false,
  className,
}: TemperaturaDoNegocioProps) {
  const t = useT();
  const podeEditar = usePermission("pipeline.move_card");
  const editMutation = useEditLead(pipelineId);
  const bloqueado = somenteLeitura || !podeEditar || editMutation.isPending;

  const tagsAtuais = Array.isArray(lead.tags) ? lead.tags : [];
  const tagsLower = new Set(tagsAtuais.map((tag) => tag.trim().toLowerCase()));
  const outrasTags = tagsAtuais.filter((tag) => !TEMP_KEYS.has(tag.trim().toLowerCase()));

  const alternarTemperatura = (chave: string) => {
    if (bloqueado) return;
    const jaAtiva = tagsLower.has(chave);
    const paraRemover = tagsAtuais.filter((tag) => TEMP_KEYS.has(tag.trim().toLowerCase()));

    if (jaAtiva) {
      editMutation.mutate({
        leadId: lead.id,
        patch: { tags_remover: paraRemover.length > 0 ? paraRemover : [chave] },
      });
      return;
    }

    const removerOutras = paraRemover.filter((tag) => tag.trim().toLowerCase() !== chave);
    editMutation.mutate({
      leadId: lead.id,
      patch: {
        tags_adicionar: [chave],
        ...(removerOutras.length > 0 ? { tags_remover: removerOutras } : {}),
      },
    });
  };

  const parar = (e: MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <div
      className={cn("mt-1.5 flex flex-col gap-1", className)}
      onClick={parar}
      onPointerDown={parar}
      data-testid="temperatura-do-negocio"
    >
      <div className="flex flex-wrap items-center gap-1">
        {TEMPERATURAS.map(({ key, label, Icon, activeClass, inactiveClass }) => {
          const ativa = tagsLower.has(key);
          return (
            <button
              key={key}
              type="button"
              disabled={bloqueado}
              aria-pressed={ativa}
              aria-label={`${t("Temperatura")}: ${label}`}
              onClick={() => alternarTemperatura(key)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-colors",
                "disabled:cursor-not-allowed disabled:opacity-60",
                ativa ? activeClass : inactiveClass,
              )}
            >
              <Icon size={11} weight={ativa ? "fill" : "bold"} aria-hidden />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {outrasTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          {outrasTags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="inline-flex max-w-[140px] truncate rounded-full bg-[#199f94]/15 px-2 py-0.5 text-[10px] font-semibold text-[#14857c] dark:bg-[#22b8ac]/20 dark:text-[#5eead4]"
              title={tag}
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
