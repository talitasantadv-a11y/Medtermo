export function gerarLinkWhatsapp(telefone: string, mensagem: string): string {
  const digitos = telefone.replace(/\D/g, "");
  const comPais = digitos.length <= 11 ? `55${digitos}` : digitos;
  return `https://wa.me/${comPais}?text=${encodeURIComponent(mensagem)}`;
}

export function mensagemLembreteSessao(params: {
  nomeParte: string;
  numeroCnj: string;
  dataFormatada: string;
  horario: string;
  local: string;
}): string {
  const { nomeParte, numeroCnj, dataFormatada, horario, local } = params;
  return (
    `Olá, ${nomeParte}! Este é um lembrete da sua sessão de mediação/conciliação ` +
    `referente ao processo nº ${numeroCnj}, marcada para ${dataFormatada} às ${horario}` +
    `${local ? ` (${local})` : ""}. Por favor, confirme sua presença.`
  );
}
