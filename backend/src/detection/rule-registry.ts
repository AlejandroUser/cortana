import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface RulePackStatus {
  engine: 'yara-x' | 'sigma-windows';
  file: string;
  available: boolean;
  ruleCount: number;
  sha256: string | null;
  mitreTags: string[];
  updatedAt: string | null;
}

export interface RuleRegistryStatus {
  checkedAt: string;
  packs: RulePackStatus[];
  totalRules: number;
  atlasCovered: boolean;
}

function sha256File(content: Buffer): string {
  return createHash('sha256').update(content).digest('hex');
}

export function inspectRuleRegistry(projectRoot: string): RuleRegistryStatus {
  const checkedAt = new Date().toISOString();
  const yaraPath = path.join(projectRoot, 'backend', 'src', 'detection', 'rules', 'baseline_defensive.yar');
  const sigmaPath = path.join(projectRoot, 'backend', 'src', 'detection', 'rules', 'sigma-windows', 'windows_defensive.yml');

  const packs: RulePackStatus[] = [];

  // 1. YARA-X rules pack
  if (fs.existsSync(yaraPath)) {
    const raw = fs.readFileSync(yaraPath);
    const text = raw.toString('utf8');
    const ruleMatches = text.match(/^\s*rule\s+[A-Za-z0-9_]+\s*\{/gm) ?? [];
    const atlasTags = text.match(/AML\.T\d{4}(?:\.\d{3})?/g) ?? [];
    const stat = fs.statSync(yaraPath);
    packs.push({
      engine: 'yara-x',
      file: 'backend/src/detection/rules/baseline_defensive.yar',
      available: true,
      ruleCount: ruleMatches.length,
      sha256: sha256File(raw),
      mitreTags: [...new Set(atlasTags)],
      updatedAt: stat.mtime.toISOString(),
    });
  } else {
    packs.push({
      engine: 'yara-x',
      file: 'backend/src/detection/rules/baseline_defensive.yar',
      available: false,
      ruleCount: 0,
      sha256: null,
      mitreTags: [],
      updatedAt: null,
    });
  }

  // 2. Sigma Windows rules pack
  if (fs.existsSync(sigmaPath)) {
    const raw = fs.readFileSync(sigmaPath);
    const text = raw.toString('utf8');
    const idMatches = text.match(/^id:\s*[0-9a-f-]{36}\s*$/gim) ?? [];
    const tagMatches = text.match(/attack\.[a-z0-9._-]+/gi) ?? [];
    const stat = fs.statSync(sigmaPath);
    packs.push({
      engine: 'sigma-windows',
      file: 'backend/src/detection/rules/sigma-windows/windows_defensive.yml',
      available: true,
      ruleCount: idMatches.length,
      sha256: sha256File(raw),
      mitreTags: [...new Set(tagMatches.map((t) => t.toLowerCase()))],
      updatedAt: stat.mtime.toISOString(),
    });
  } else {
    packs.push({
      engine: 'sigma-windows',
      file: 'backend/src/detection/rules/sigma-windows/windows_defensive.yml',
      available: false,
      ruleCount: 0,
      sha256: null,
      mitreTags: [],
      updatedAt: null,
    });
  }

  const totalRules = packs.reduce((acc, p) => acc + p.ruleCount, 0);
  const atlasCovered = packs.some((p) => p.mitreTags.some((t) => /aml/i.test(t)));

  return {
    checkedAt,
    packs,
    totalRules,
    atlasCovered,
  };
}
