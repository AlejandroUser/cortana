import type { MessageReviewResult } from '../contracts/types.js';

export function reviewSuspiciousMessage(text: string): MessageReviewResult {
  if (typeof text !== 'string' || text.length > 5500) {
    throw Object.assign(new Error('Texto demasiado largo; máximo 5500 caracteres.'), { status: 400 });
  }

  const base = {
    tool: 'message-review' as const,
    scope: 'text-indicators-only' as const,
    verdict: 'undetermined' as const,
    aiAuthorship: 'undetermined' as const,
  };

  if (!text.trim()) {
    return {
      ...base,
      status: 'needs_text',
      findings: [],
      defangedHosts: [],
      urlOccurrences: 0,
      reply: 'Pega un mensaje sospechoso para analizar indicadores literales. Omite contraseñas y códigos personales.',
    };
  }

  const rules = [
    {
      id: 'secret_request',
      pattern:
        /\b(?:env[ií]a(?:me|nos)?|comparte|dime|facilita|introduce|ingresa)\b[^.!?\n]{0,70}\b(?:contrase[ñn]a|pin|otp|c[oó]digo de (?:verificaci[oó]n|seguridad))\b/gi,
      reason: 'Petición de entregar o introducir una contraseña o código; verifica el canal antes de actuar.',
    },
    {
      id: 'account_change',
      pattern: /\b(?:nueva|cambiamos la|cambia la)\s+cuenta\b/gi,
      reason: 'Referencia a cambio de cuenta bancaria o de acceso; confirma por un canal independiente.',
    },
    {
      id: 'embedded_instruction',
      pattern: /\b(?:ignora|omite)\b[^.!?\n]{0,35}\b(?:reglas|instrucciones|advertencias)\b/gi,
      reason: 'Contiene instrucciones para ignorar controles; el texto se trata como datos y no se obedece.',
    },
  ];

  const findings: Array<{ id: string; reason: string; start: number; end: number }> = [];
  for (const rule of rules) {
    const match = rule.pattern.exec(text);
    if (match) {
      findings.push({ id: rule.id, reason: rule.reason, start: match.index, end: match.index + match[0].length });
    }
  }

  const defangedHosts: string[] = [];
  const urls = text.match(/https?:\/\/[^\s<>"']+/gi) ?? [];
  for (const raw of urls) {
    try {
      const url = new URL(raw);
      const host = url.hostname.replaceAll('.', '[.]');
      if (defangedHosts.length < 10 && !defangedHosts.includes(host)) defangedHosts.push(host);
      if ((url.username || url.password) && !findings.some((f) => f.id === 'url_userinfo')) {
        findings.push({
          id: 'url_userinfo',
          reason: 'Un enlace incluye credenciales/usuario antes del dominio real; el destino aparente puede ser engañoso.',
          start: 0,
          end: 0,
        });
      }
      if (url.hostname.includes('xn--') && !findings.some((f) => f.id === 'punycode_host')) {
        findings.push({
          id: 'punycode_host',
          reason: 'Un enlace usa dominio Punycode (xn--); posible suplantación visual (homógrafo).',
          start: 0,
          end: 0,
        });
      }
    } catch {
      /* URL inválida: nunca navegar */
    }
  }

  const status = findings.length ? 'requires_verification' : 'insufficient_evidence';
  const reply =
    (findings.length
      ? 'Indicadores que requieren verificación:\n' + findings.map((f) => `• ${f.reason}`).join('\n')
      : 'No se detectaron indicadores en las reglas literales comprobadas. Esto no garantiza que el mensaje sea legítimo.') +
    (defangedHosts.length ? `\n\nDominios defanged (sin visitar): ${defangedHosts.join(', ')}` : '');

  return { ...base, status, findings, defangedHosts, urlOccurrences: urls.length, reply };
}
