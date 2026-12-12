import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { Parte, Processo as ProcessoType } from "../types";
import { excluirProcesso, obterProcesso } from "../services/processoService";
import {
  baixarDocxSessao,
  baixarPdfSessao,
  enviarEvidencia,
  removerEvidencia,
  urlDaEvidencia,
} from "../services/sessaoService";
import { mensagemErro } from "../services/api";
import { Spinner } from "../components/common/Spinner";
import { BadgeStatusSessao } from "../components/common/Badge";
import { LABELS_RESULTADO, ResultadoSessao } from "../types/termo";
import { formatarDataBr } from "../utils/formatacao";
import { gerarLinkWhatsapp, mensagemLembreteSessao } from "../utils/whatsapp";

export default function Processo() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [processo, setProcesso] = useState<ProcessoType | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [baixando, setBaixando] = useState<number | null>(null);
  const [baixandoDocx, setBaixandoDocx] = useState<number | null>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [enviandoEvidencia, setEnviandoEvidencia] = useState<number | null>(null);

  async function carregar() {
    if (!id) return;
    setCarregando(true);
    try {
      const dados = await obterProcesso(Number(id));
      setProcesso(dados);
    } catch (erro) {
      toast.error(mensagemErro(erro));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleBaixar(sessaoId: number) {
    if (!processo) return;
    setBaixando(sessaoId);
    try {
      await baixarPdfSessao(sessaoId, `termo-${processo.numeroCnj}-sessao-${sessaoId}.pdf`);
    } catch (erro) {
      toast.error(mensagemErro(erro));
    } finally {
      setBaixando(null);
    }
  }

  async function handleBaixarDocx(sessaoId: number) {
    if (!processo) return;
    setBaixandoDocx(sessaoId);
    try {
      await baixarDocxSessao(sessaoId, `termo-${processo.numeroCnj}-sessao-${sessaoId}.docx`);
    } catch (erro) {
      toast.error(mensagemErro(erro));
    } finally {
      setBaixandoDocx(null);
    }
  }

  if (carregando) {
    return (
      <div className="flex justify-center py-16 text-brand-700">
        <Spinner tamanho={28} />
      </div>
    );
  }

  if (!processo) return <p className="text-neutral-500">Processo não encontrado.</p>;

  const requerentes = processo.partes.filter((p) => p.polo === "requerente");
  const requeridos = processo.partes.filter((p) => p.polo === "requerido");
  const temSessaoFinalizada = (processo.sessoes || []).some((s) => s.status === "finalizado");
  const proximaSessao = (processo.sessoes || []).find((s) => s.status !== "finalizado");

  function linkLembreteWhatsapp(parte: Parte): string | null {
    if (!parte.telefone) return null;
    const mensagem = proximaSessao
      ? mensagemLembreteSessao({
          nomeParte: parte.nomeCompleto,
          numeroCnj: processo!.numeroCnj,
          dataFormatada: formatarDataBr(proximaSessao.dataSessao),
          horario: proximaSessao.horarioInicio,
          local: proximaSessao.local || "",
        })
      : `Olá, ${parte.nomeCompleto}! Este é um lembrete sobre o processo nº ${processo!.numeroCnj}.`;
    return gerarLinkWhatsapp(parte.telefone, mensagem);
  }

  async function handleEnviarEvidencia(sessaoId: number, arquivo: File) {
    setEnviandoEvidencia(sessaoId);
    try {
      await enviarEvidencia(sessaoId, arquivo);
      toast.success("Evidência anexada.");
      await carregar();
    } catch (erro) {
      toast.error(mensagemErro(erro));
    } finally {
      setEnviandoEvidencia(null);
    }
  }

  async function handleRemoverEvidencia(sessaoId: number) {
    setEnviandoEvidencia(sessaoId);
    try {
      await removerEvidencia(sessaoId);
      toast.success("Evidência removida.");
      await carregar();
    } catch (erro) {
      toast.error(mensagemErro(erro));
    } finally {
      setEnviandoEvidencia(null);
    }
  }

  async function handleExcluir() {
    if (!processo) return;
    if (!confirm(`Excluir a mediação do processo ${processo.numeroCnj}? Essa ação não pode ser desfeita.`)) {
      return;
    }
    setExcluindo(true);
    try {
      await excluirProcesso(processo.id);
      toast.success("Mediação excluída.");
      navigate("/");
    } catch (erro) {
      toast.error(mensagemErro(erro));
    } finally {
      setExcluindo(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-mono text-lg font-semibold text-neutral-900">{processo.numeroCnj}</h1>
          <p className="text-sm text-neutral-500">
            {processo.lotacao || "Lotação não informada"}
            {processo.comarca ? ` • ${processo.comarca}` : ""}
          </p>
        </div>
        <div className="flex gap-2">
          {!temSessaoFinalizada && (
            <button
              className="btn-secondary !border-red-200 !text-red-600 hover:!bg-red-50"
              onClick={handleExcluir}
              disabled={excluindo}
              title="Excluir esta mediação (só é possível sem termo finalizado)"
            >
              {excluindo && <Spinner />}
              Excluir mediação
            </button>
          )}
          <button
            className="btn-primary"
            onClick={() => navigate(`/nova-mediacao?cnj=${encodeURIComponent(processo.numeroCnj)}`)}
          >
            + Nova sessão
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="card">
          <h2 className="mb-2 text-sm font-semibold uppercase text-neutral-500">Requerente(s)</h2>
          {requerentes.map((p, i) => (
            <div key={i} className="mb-2 text-sm text-neutral-700 last:mb-0">
              <p>
                {p.nomeCompleto} {p.cpf && <span className="text-neutral-400">— {p.cpf}</span>}
              </p>
              {p.advogadoNome && (
                <span className="block text-xs text-neutral-400">
                  Adv.: {p.advogadoNome} {p.advogadoOab && `(OAB ${p.advogadoOab})`}
                </span>
              )}
              {linkLembreteWhatsapp(p) && (
                <a
                  href={linkLembreteWhatsapp(p)!}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-green-700 hover:underline"
                >
                  Enviar lembrete por WhatsApp
                </a>
              )}
            </div>
          ))}
        </div>
        <div className="card">
          <h2 className="mb-2 text-sm font-semibold uppercase text-neutral-500">Requerido(s)</h2>
          {requeridos.map((p, i) => (
            <div key={i} className="mb-2 text-sm text-neutral-700 last:mb-0">
              <p>
                {p.nomeCompleto} {p.cpf && <span className="text-neutral-400">— {p.cpf}</span>}
              </p>
              {p.advogadoNome && (
                <span className="block text-xs text-neutral-400">
                  Adv.: {p.advogadoNome} {p.advogadoOab && `(OAB ${p.advogadoOab})`}
                </span>
              )}
              {linkLembreteWhatsapp(p) && (
                <a
                  href={linkLembreteWhatsapp(p)!}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-green-700 hover:underline"
                >
                  Enviar lembrete por WhatsApp
                </a>
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase text-neutral-500">Histórico de sessões</h2>
        {!processo.sessoes || processo.sessoes.length === 0 ? (
          <p className="card text-sm text-neutral-500">Nenhuma sessão registrada ainda.</p>
        ) : (
          <div className="space-y-3">
            {processo.sessoes.map((s) => (
              <div key={s.id} className="card flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-medium text-neutral-800">
                    {formatarDataBr(s.dataSessao)} às {s.horarioInicio} — {s.modelo?.nome}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <BadgeStatusSessao status={s.status} />
                    {s.resultado && (
                      <span className="badge bg-neutral-100 text-neutral-600">
                        {LABELS_RESULTADO[s.resultado as ResultadoSessao]}
                      </span>
                    )}
                    {s.linkReuniao && (
                      <a
                        href={s.linkReuniao}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-brand-700 hover:underline"
                      >
                        Link da videochamada
                      </a>
                    )}
                  </div>
                  {s.status !== "finalizado" && (
                    <div className="mt-2 flex items-center gap-2 text-xs">
                      {s.evidenciaPath ? (
                        <>
                          <a
                            href={urlDaEvidencia(s) || "#"}
                            target="_blank"
                            rel="noreferrer"
                            className="font-medium text-brand-700 hover:underline"
                          >
                            Ver evidência anexada
                          </a>
                          <button
                            className="text-neutral-400 hover:text-red-600"
                            onClick={() => handleRemoverEvidencia(s.id)}
                            disabled={enviandoEvidencia === s.id}
                          >
                            remover
                          </button>
                        </>
                      ) : (
                        <label className="cursor-pointer font-medium text-neutral-500 hover:underline">
                          {enviandoEvidencia === s.id ? "Enviando..." : "+ Anexar print/evidência"}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="hidden"
                            disabled={enviandoEvidencia === s.id}
                            onChange={(e) => {
                              const arquivo = e.target.files?.[0];
                              if (arquivo) handleEnviarEvidencia(s.id, arquivo);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      )}
                    </div>
                  )}
                </div>
                {s.status === "finalizado" && (
                  <div className="flex gap-2">
                    <button
                      className="btn-secondary"
                      onClick={() => handleBaixarDocx(s.id)}
                      disabled={baixandoDocx === s.id}
                    >
                      {baixandoDocx === s.id && <Spinner />}
                      Word
                    </button>
                    <button
                      className="btn-secondary"
                      onClick={() => handleBaixar(s.id)}
                      disabled={baixando === s.id}
                    >
                      {baixando === s.id && <Spinner />}
                      PDF
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
