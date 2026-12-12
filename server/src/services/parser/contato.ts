// Extração de telefone e e-mail no texto do processo. Formatos comuns:
// "(65) 99999-9999", "65 3333-4444", "fulano@exemplo.com.br"

export const TELEFONE_REGEX = /\(?\d{2}\)?[\s.-]?9?\d{4}[\s.-]?\d{4}/g;

export const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

export function extrairTelefonesDoTexto(texto: string): string[] {
  TELEFONE_REGEX.lastIndex = 0;
  const encontrados: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = TELEFONE_REGEX.exec(texto))) {
    const digitos = match[0].replace(/\D/g, "");
    if (digitos.length === 10 || digitos.length === 11) {
      encontrados.push(formatarTelefone(digitos));
    }
  }
  return encontrados;
}

export function extrairEmailsDoTexto(texto: string): string[] {
  EMAIL_REGEX.lastIndex = 0;
  const encontrados: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = EMAIL_REGEX.exec(texto))) {
    encontrados.push(match[0].toLowerCase());
  }
  return encontrados;
}

export function formatarTelefone(digitos: string): string {
  const ddd = digitos.slice(0, 2);
  const resto = digitos.slice(2);
  if (resto.length === 9) {
    return `(${ddd}) ${resto.slice(0, 5)}-${resto.slice(5)}`;
  }
  return `(${ddd}) ${resto.slice(0, 4)}-${resto.slice(4)}`;
}

export function gerarLinkWhatsapp(telefone: string, mensagem: string): string {
  const digitos = telefone.replace(/\D/g, "");
  const comPais = digitos.length <= 11 ? `55${digitos}` : digitos;
  return `https://wa.me/${comPais}?text=${encodeURIComponent(mensagem)}`;
}
