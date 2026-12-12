import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Sessao } from "../types";
import { listarAgenda } from "../services/sessaoService";
import { mensagemErro } from "../services/api";
import { BadgeStatusSessao } from "../components/common/Badge";
import { Spinner } from "../components/common/Spinner";
import { LABELS_RESULTADO, ResultadoSessao } from "../types/termo";
import { dataParaInputDate, formatarDataExtenso } from "../utils/formatacao";
import { gerarLinkWhatsapp, mensagemLembreteSessao } from "../utils/whatsapp";

export default function Agenda() {
  const navigate = useNavigate();
  const [data, setData] = useState(dataParaInputDate(new Date()));
  const [sessoes, setSessoes] = useState<Sessao[]>([]);
  const [carregando, setCarregando] = useState(true);

  async function carregar(dataConsulta: string) {
    setCarregando(true);
    try {
      const resposta = await listarAgenda(dataConsulta);
      setSessoes(resposta.sessoes);
    } catch (erro) {
      toast.error(mensagemErro(erro));
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregar(data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  function irParaHoje() {
    setData(dataParaInputDate(new Date()));
  }

  return (
    <div>
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">Agenda do dia</h1>
          <p className="text-sm text-neutral-500">{formatarDataExtenso(data)}</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-secondary" onClick={irParaHoje}>
            Hoje
          </button>
          <input
            type="date"
            className="input"
            value={data}
            onChange={(e) => setData(e.target.value)}
          />
        </div>
      </div>

      {carregando ? (
        <div className="flex justify-center py-16 text-brand-700">
          <Spinner tamanho={28} />
        </div>
      ) : sessoes.length === 0 ? (
        <div className="card text-center text-neutral-500">Nenhuma sessão marcada para este dia.</div>
      ) : (
        <div className="space-y-3">
          {sessoes.map((s) => {
            const requerentes = (s.processo?.partes || []).filter((p) => p.polo === "requerente");
            const requeridos = (s.processo?.partes || []).filter((p) => p.polo === "requerido");
            const todasPartes = [...requerentes, ...requeridos];
            return (
              <div key={s.id} className="card">
                <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold text-neutral-800">
                      {s.horarioInicio}
                      {s.horarioEncerramento ? ` às ${s.horarioEncerramento}` : ""} —{" "}
                      <span className="font-mono font-normal text-neutral-600">{s.processo?.numeroCnj}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      {s.modalidade === "virtual" ? s.plataformaVirtual || "Virtual" : s.local || "Presencial"}
                      {" • "}
                      {s.modelo?.nome}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <BadgeStatusSessao status={s.status} />
                    {s.resultado && (
                      <span className="badge bg-neutral-100 text-neutral-600">
                        {LABELS_RESULTADO[s.resultado as ResultadoSessao]}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-neutral-500">
                  <span>
                    <span className="text-neutral-400">Req.: </span>
                    {requerentes.map((p) => p.nomeCompleto).join(", ") || "—"}
                  </span>
                  <span>
                    <span className="text-neutral-400">Reqdo.: </span>
                    {requeridos.map((p) => p.nomeCompleto).join(", ") || "—"}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3">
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
                  {todasPartes
                    .filter((p) => p.telefone)
                    .map((p, i) => (
                      <a
                        key={i}
                        href={gerarLinkWhatsapp(
                          p.telefone!,
                          mensagemLembreteSessao({
                            nomeParte: p.nomeCompleto,
                            numeroCnj: s.processo?.numeroCnj || "",
                            dataFormatada: formatarDataExtenso(data),
                            horario: s.horarioInicio,
                            local: s.local || "",
                          })
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-green-700 hover:underline"
                      >
                        Lembrete p/ {p.nomeCompleto.split(" ")[0]}
                      </a>
                    ))}
                  {s.processoId && (
                    <button
                      className="ml-auto text-xs font-medium text-neutral-500 hover:underline"
                      onClick={() => navigate(`/processos/${s.processoId}`)}
                    >
                      Ver processo →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
