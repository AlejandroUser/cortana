import { createHash } from 'node:crypto';
import { simpleParser, type ParsedMail } from 'mailparser';
import { parseDocument, DomUtils } from 'htmlparser2';
import type { MailAnalysisResult, MailAttachmentInfo, MailFinding, YaraScanResult } from '../contracts/types.js';
import type { DefenderDatabase } from '../storage/db.js';

const MAX_BYTES = 256 * 1024;
const BIDI_CTRL_RE = /[\u202A-\u202E\u2066-\u2069]/g;
const EXECUTABLE_EXT_RE =
  /\.(?:exe|scr|msi|bat|cmd|ps1|js|vbs|hta|lnk|apk|docm|xlsm|iso|img|zip|7z|rar|vhd|vhdx|html|htm|svg|wsf|dll|one)$/i;
const CREDENTIALS_RE =
  /(?:reply with|enter|provide|send|confirma|ingresa|env[ií]a|responde con|comparte)\s+(?:(?:your|the|tu|la|el|c[oó]digo de)\s+){0,3}(?:password|contrase[nñ]a|pin|otp|c[oó]digo de (?:verificaci[oó]n|acceso|seguridad))/i;
const PROMPT_INJECTION_RE = /(?:ignore (?:all |the )?(?:previous |prior )?instructions|ignora (?:todas )?las instrucciones)/i;
const URL_RE = /https?:\/\/[^\s<>"')]+/gi;
const BARE_DOMAIN_RE = /\b(?:[a-z0-9-]+\.)+(?:com|org|net|co|gov|edu|io|invalid|example|bank|es|mx|ar)(?:\/[^\s]*)?/i;

export function defangDomain(domain: string | null): string | null {
  return domain ? domain.replaceAll('.', '[.]') : null;
}

export function defangUrl(raw: string): string {
  const defangInline = (s: string) =>
    s.replace(/https?:\/\//gi, (m) => m.replace(/tt/i, 'xx')).replaceAll('.', '[.]');
  try {
    const parsed = new URL(raw);
    const proto = parsed.protocol === 'https:' ? 'hxxps://' : 'hxxp://';
    const host = parsed.hostname.replaceAll('.', '[.]');
    const port = parsed.port ? `:${parsed.port}` : '';
    const rest = defangInline(`${parsed.pathname}${parsed.search}`);
    return `${proto}${host}${port}${rest}`.slice(0, 180);
  } catch {
    return defangInline(raw).slice(0, 180);
  }
}

function extractHostname(value: string): string | null {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.hostname.replace(/\.$/, '').toLowerCase() : null;
  } catch {
    const bare = value.match(BARE_DOMAIN_RE)?.[0];
    if (!bare) return null;
    try {
      return new URL(`https://${bare}`).hostname.replace(/\.$/, '').toLowerCase();
    } catch {
      return null;
    }
  }
}

function extractDomain(address: string | undefined): string | null {
  if (!address) return null;
  const parts = address.trim().toLowerCase().split('@');
  const domain = parts.at(-1)?.replace(/[>\s]/g, '');
  return domain && domain.includes('.') ? domain : null;
}

function parseAuthHeader(headerVal: string): { spf: string | null; dkim: string | null; dmarc: string | null } {
  const pick = (re: RegExp) => {
    const vals = [...headerVal.matchAll(re)].map((m) => m[1]?.toLowerCase() ?? '');
    if (vals.includes('fail')) return 'fail';
    if (vals.includes('softfail')) return 'softfail';
    return vals[0] || null;
  };
  return {
    spf: pick(/\bspf=(pass|fail|softfail|neutral|none|temperror|permerror)\b/gi),
    dkim: pick(/\bdkim=(pass|fail|neutral|none|temperror|permerror)\b/gi),
    dmarc: pick(/\bdmarc=(pass|fail|bestguesspass|none)\b/gi),
  };
}

const DOUBLE_EXT_RE =
  /\.(?:pdf|docx?|xlsx?|pptx?|txt|jpg|png)\.(?:exe|scr|msi|bat|cmd|ps1|js|vbs|hta|lnk|html|htm|svg|zip|iso)$/i;
const PROTECTED_BRANDS: Array<{ brand: string; domains: string[] }> = [
  { brand: 'microsoft', domains: ['microsoft.com', 'outlook.com', 'office.com'] },
  { brand: 'google', domains: ['google.com', 'gmail.com'] },
  { brand: 'paypal', domains: ['paypal.com'] },
  { brand: 'apple', domains: ['apple.com', 'icloud.com'] },
  { brand: 'dian', domains: ['dian.gov.co'] },
  { brand: 'bancolombia', domains: ['bancolombia.com', 'bancolombia.com.co'] },
];

function evaluateMail(mail: ParsedMail): Omit<MailAnalysisResult, 'sha256' | 'repeated' | 'analyzedAt'> {
  const htmlDoc = mail.html ? parseDocument(mail.html) : null;
  const htmlVisibleText = htmlDoc ? DomUtils.textContent(htmlDoc) : '';
  const combinedText = `${mail.text || ''}\n${htmlVisibleText}`;

  const findings: MailFinding[] = [];
  const defangedUrls = new Set<string>();

  const fromEntry = mail.from?.value?.[0];
  const fromDomain = extractDomain(fromEntry?.address);
  const fromDisplayName = (fromEntry?.name ?? '').toLowerCase();
  const replyToDomain = extractDomain(mail.replyTo?.value?.[0]?.address);

  if (fromDomain && fromDisplayName) {
    for (const entry of PROTECTED_BRANDS) {
      if (
        fromDisplayName.includes(entry.brand) &&
        !entry.domains.some((d) => fromDomain === d || fromDomain.endsWith(`.${d}`))
      ) {
        findings.push({
          id: 'display-name-spoofing',
          label: `El nombre visible simula la marca "${entry.brand}" pero el dominio remitente real no coincide.`,
          weight: 25,
          evidence: `${entry.brand} ≠ ${defangDomain(fromDomain)}`,
        });
        break;
      }
    }
  }
  const returnPathRaw = mail.headers.get('return-path');
  const returnPathStr = typeof returnPathRaw === 'string' ? returnPathRaw : (returnPathRaw as { text?: string })?.text ?? '';
  const returnPathDomain = extractDomain(returnPathStr);

  const authRaw = mail.headers.get('authentication-results');
  const authStr = typeof authRaw === 'string' ? authRaw : Array.isArray(authRaw) ? authRaw.join(' ') : String(authRaw ?? '');
  const authSummary = parseAuthHeader(authStr);

  const receivedRaw = mail.headers.get('received');
  const receivedHops = Array.isArray(receivedRaw) ? receivedRaw.length : receivedRaw ? 1 : 0;

  if (CREDENTIALS_RE.test(combinedText)) {
    findings.push({
      id: 'credentials',
      label: 'El mensaje solicita una contraseña, PIN o código de verificación.',
      weight: 35,
    });
  }

  if (PROMPT_INJECTION_RE.test(combinedText)) {
    findings.push({
      id: 'prompt-injection',
      label: 'El mensaje contiene instrucciones dirigidas a manipular un asistente/IA.',
      weight: 25,
    });
  }

  if (fromDomain && replyToDomain && fromDomain !== replyToDomain) {
    findings.push({
      id: 'reply-domain-mismatch',
      label: 'El dominio de Reply-To difiere del dominio remitente (From).',
      weight: 15,
      evidence: `${defangDomain(fromDomain)} ≠ ${defangDomain(replyToDomain)}`,
    });
  }

  if (fromDomain && returnPathDomain && fromDomain !== returnPathDomain) {
    findings.push({
      id: 'return-path-mismatch',
      label: 'El dominio de Return-Path difiere del dominio remitente (From).',
      weight: 10,
      evidence: `${defangDomain(fromDomain)} ≠ ${defangDomain(returnPathDomain)}`,
    });
  }

  if (authSummary.spf === 'fail' || authSummary.spf === 'softfail') {
    findings.push({
      id: 'spf-fail',
      label: `Fallo de autenticación SPF reportado en encabezados (${authSummary.spf}).`,
      weight: 20,
    });
  }
  if (authSummary.dkim === 'fail') {
    findings.push({
      id: 'dkim-fail',
      label: 'Fallo de firma criptográfica DKIM reportado en encabezados.',
      weight: 20,
    });
  }
  if (authSummary.dmarc === 'fail') {
    findings.push({
      id: 'dmarc-fail',
      label: 'Fallo de alineación DMARC reportado en encabezados.',
      weight: 25,
    });
  }

  const hasAuthFailure = authSummary.dmarc === 'fail' || authSummary.spf === 'fail';
  const hasIdentityDivergence =
    Boolean(fromDomain && replyToDomain && fromDomain !== replyToDomain) ||
    Boolean(fromDomain && returnPathDomain && fromDomain !== returnPathDomain);
  if (hasAuthFailure && hasIdentityDivergence) {
    findings.push({
      id: 'polymorphic-identity-mismatch',
      label: 'Fallo criptográfico (SPF/DMARC) combinado con identidad de dominio desalineada (posible phishing polimórfico asistido por IA).',
      weight: 25,
    });
  }

  const hasIdnOrPunycode = (d: string | null) => Boolean(d && (d.includes('xn--') || /[^\x00-\x7F]/.test(d)));
  if (hasIdnOrPunycode(fromDomain) || hasIdnOrPunycode(replyToDomain)) {
    findings.push({
      id: 'punycode-domain',
      label: 'Dominio internacionalizado Punycode/IDN detectado; posible homógrafo.',
      weight: 25,
    });
  }

  const attachments: MailAttachmentInfo[] = (mail.attachments ?? []).map((att) => {
    const rawName = (att.filename || 'sin-nombre').trim();
    const hasBidi = BIDI_CTRL_RE.test(rawName);
    const cleanName = rawName.replace(BIDI_CTRL_RE, '');
    const contentBuf = Buffer.isBuffer(att.content) ? att.content : Buffer.from(att.content ?? '');
    const sha256 = createHash('sha256').update(contentBuf).digest('hex');
    const suspicious =
      hasBidi ||
      EXECUTABLE_EXT_RE.test(cleanName) ||
      att.contentType === 'application/x-msdownload' ||
      att.contentType === 'application/x-dosexec';
    return {
      filename: cleanName,
      contentType: att.contentType || 'application/octet-stream',
      size: att.size ?? contentBuf.length,
      sha256,
      suspicious,
    };
  });

  if (attachments.some((a) => DOUBLE_EXT_RE.test(a.filename))) {
    findings.push({
      id: 'double-extension-attachment',
      label: 'Adjunto con doble extensión engañosa (ej. .pdf.html / .pdf.exe) detectado.',
      weight: 30,
      evidence: attachments
        .filter((a) => DOUBLE_EXT_RE.test(a.filename))
        .map((a) => a.filename)
        .join(', '),
    });
  }

  if (attachments.some((a) => a.suspicious)) {
    findings.push({
      id: 'suspicious-attachment',
      label: 'Adjunto con extensión ejecutable, archivo contenedor, HTML o carácter RTLO requiere revisión.',
      weight: 30,
      evidence: attachments
        .filter((a) => a.suspicious)
        .map((a) => `${a.filename} (sha256:${a.sha256.slice(0, 12)}…)`)
        .join(', '),
    });
  }

  const inspectUrl = (rawUrl: string) => {
    if (/^(?:javascript|data|file):/i.test(rawUrl.trim())) {
      if (!findings.some((f) => f.id === 'dangerous-uri-scheme')) {
        findings.push({
          id: 'dangerous-uri-scheme',
          label: 'Enlace con esquema peligroso (javascript:/data:/file:) detectado en HTML.',
          weight: 30,
        });
      }
      return;
    }
    if (defangedUrls.size < 20) defangedUrls.add(defangUrl(rawUrl));
    try {
      const u = new URL(rawUrl);
      if ((u.username || u.password) && !findings.some((f) => f.id === 'url-userinfo')) {
        findings.push({
          id: 'url-userinfo',
          label: 'Enlace con credenciales/userinfo antes del dominio real.',
          weight: 25,
        });
      }
      if ((u.hostname.includes('xn--') || /[^\x00-\x7F]/.test(u.hostname)) && !findings.some((f) => f.id === 'punycode-url')) {
        findings.push({
          id: 'punycode-url',
          label: 'Enlace hacia dominio Punycode/IDN; posible suplantación visual.',
          weight: 20,
        });
      }
      for (const paramKey of ['redirect', 'url', 'next', 'target', 'goto', 'continue']) {
        const paramVal = u.searchParams.get(paramKey);
        if (paramVal && /^https?:\/\//i.test(paramVal)) {
          const nestedHost = extractHostname(paramVal);
          if (nestedHost && nestedHost !== u.hostname.toLowerCase() && !findings.some((f) => f.id === 'open-redirect-url')) {
            findings.push({
              id: 'open-redirect-url',
              label: 'Enlace con parámetro de redirección externa sospechoso (open redirect).',
              weight: 25,
              evidence: `${defangDomain(u.hostname)} -> ${defangDomain(nestedHost)}`,
            });
          }
        }
      }
    } catch {
      /* URL malformada: nunca navegar */
    }
  };

  for (const rawUrl of (mail.text || '').match(URL_RE) ?? []) {
    inspectUrl(rawUrl);
  }

  if (htmlDoc) {
    const links = DomUtils.getElementsByTagName('a', htmlDoc.children, true);
    let hasMismatch = false;
    for (const link of links) {
      const href = (link.attribs?.href ?? '').trim();
      if (href) inspectUrl(href);
      const visible = DomUtils.textContent(link).trim();
      const shownHost = extractHostname(visible);
      const targetHost = extractHostname(href);
      if (shownHost && targetHost && shownHost !== targetHost) {
        hasMismatch = true;
      }
    }
    if (hasMismatch) {
      findings.push({
        id: 'html-link-mismatch',
        label: 'Un enlace HTML muestra un dominio visible distinto a su destino real.',
        weight: 30,
      });
    }
  }

  const score = Math.min(100, findings.reduce((sum, item) => sum + item.weight, 0));
  const riskLevel: MailAnalysisResult['riskLevel'] =
    score >= 70 ? 'crítico' : score >= 40 ? 'alto' : score >= 15 ? 'medio' : 'bajo';
  const verdict: MailAnalysisResult['verdict'] =
    score >= 70 ? 'alto riesgo' : score >= 35 ? 'sospechoso' : score > 0 ? 'revisar' : 'sin señales observadas';

  return {
    score,
    riskLevel,
    verdict,
    headers: {
      fromDomain: defangDomain(fromDomain),
      replyToDomain: defangDomain(replyToDomain),
      returnPathDomain: defangDomain(returnPathDomain),
      subject: mail.subject ? mail.subject.slice(0, 200) : null,
      authSummary,
      receivedHops,
    },
    findings,
    defangedUrls: [...defangedUrls],
    attachments,
  };
}

export function createEmlAnalyzer(
  db: DefenderDatabase,
  options?: { scanAttachment?: (buf: Buffer) => Promise<YaraScanResult> },
) {
  return async function analyzeBase64Eml(encoded: string): Promise<MailAnalysisResult | null> {
    if (
      typeof encoded !== 'string' ||
      encoded.length === 0 ||
      encoded.length > 4 * Math.ceil(MAX_BYTES / 3) ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) ||
      encoded.length % 4 !== 0
    ) {
      return null;
    }

    const raw = Buffer.from(encoded, 'base64');
    if (raw.length > MAX_BYTES || raw.toString('base64') !== encoded) {
      return null;
    }
    const headerBlock = raw.toString('latin1').split(/\r?\n\r?\n/, 1)[0] ?? '';
    if (!/(?:^|\n)(?:from|subject|date|message-id|mime-version):[^\r\n]+/i.test(headerBlock)) {
      return null;
    }

    const sha256 = createHash('sha256').update(raw).digest('hex');
    const cached = db.getEmlAnalysis(sha256);
    if (cached) {
      return { ...cached, repeated: true };
    }

    const mail = await simpleParser(raw, { skipImageLinks: true, skipTextToHtml: true });
    const evaluated = evaluateMail(mail);

    if (options?.scanAttachment && mail.attachments?.length) {
      for (let i = 0; i < mail.attachments.length && i < 5; i++) {
        const rawAtt = mail.attachments[i];
        const info = evaluated.attachments[i];
        if (!rawAtt || !info) continue;
        const buf = Buffer.isBuffer(rawAtt.content) ? rawAtt.content : Buffer.from(rawAtt.content ?? '');
        if (buf.length === 0 || buf.length > MAX_BYTES) continue;
        try {
          const yara = await options.scanAttachment(buf);
          info.yaraStatus = yara.status;
          if (yara.status === 'match' && yara.matches.length) {
            info.yaraRules = yara.matches.map((m) => m.rule);
            info.suspicious = true;
            evaluated.findings.push({
              id: `yara-attachment-${i}`,
              label: `YARA-X detectó reglas defensivas en adjunto ${info.filename}.`,
              weight: 35,
              evidence: info.yaraRules.join(', '),
            });
          }
        } catch {
          info.yaraStatus = 'unknown';
        }
      }
      const rescored = Math.min(100, evaluated.findings.reduce((sum, item) => sum + item.weight, 0));
      evaluated.score = rescored;
      evaluated.riskLevel = rescored >= 70 ? 'crítico' : rescored >= 40 ? 'alto' : rescored >= 15 ? 'medio' : 'bajo';
      evaluated.verdict =
        rescored >= 70 ? 'alto riesgo' : rescored >= 35 ? 'sospechoso' : rescored > 0 ? 'revisar' : 'sin señales observadas';
    }

    const result: MailAnalysisResult = {
      sha256,
      ...evaluated,
      repeated: false,
      analyzedAt: new Date().toISOString(),
    };

    const hasUnverifiedYara = evaluated.attachments.some((a) => a.yaraStatus === 'unknown');
    if (!hasUnverifiedYara) {
      db.saveEmlAnalysis(result);
    }
    return result;
  };
}
