/**
 * 神社検索（v2.14.3 全文検索・地名検索改善）
 *
 * - 空白区切りの AND 検索（全角・半角スペース対応）
 * - 都道府県と市区町村が別フィールドでも横断検索できる
 * - 市区町村名は「既存 city → 住所からの抽出 → 緯度経度由来の補完データ」の順で解決
 * - 表記揺れ（全角/半角・ひらがな/カタカナ・大文字/小文字）を統一
 * - 既知の通称（こんぴらさん 等）に対応
 * - 検索対象: 名称・別名・都道府県・市区町村・住所・祭神・御利益・由緒/説明文
 * - 関連度スコアで並べ替え
 *   神社名完全一致 > 所在地の完全一致 > 神社名・別名の部分一致 > 所在地の部分一致
 *   > 祭神・御利益 > 由緒/説明文
 *   （所在地の完全一致は、神社名の部分一致より上位に置く＝地名検索で実際にそこにある神社を優先）
 * - 正規化済みインデックスを配列ごとにキャッシュ（20,000件でも入力ごとの再計算を抑える）
 */
import { distanceMeters } from "@/lib/geo";
import { effectiveCity } from "@/lib/locality";
import type { ShrineSearchParams, ShrineSearchResult, ShrineV2 } from "@/lib/types";

const DEFAULT_PAGE_SIZE = 20;

/* ============================================================
   正規化
   ============================================================ */

/** NFKC（全角→半角）・小文字化・カタカナ→ひらがな・連続空白の整理 */
function normalizeText(s: string): string {
  return (s ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0x60))
    .replace(/\s+/g, " ")
    .trim();
}

/** 空白を除去した比較用の形 */
function compact(s: string): string {
  return normalizeText(s).replace(/ /g, "");
}

/** 既知の別名・通称（神社名に含まれる語 → 別名） */
const NAME_ALIASES: Array<{ key: string; aliases: string[] }> = [
  { key: "金刀比羅", aliases: ["こんぴらさん", "こんぴらさま", "こんぴら", "琴平宮"] },
  { key: "金比羅", aliases: ["こんぴらさん", "こんぴらさま", "こんぴら"] },
  { key: "出雲大社", aliases: ["いずもおおやしろ", "いづもたいしゃ"] },
  { key: "伊勢神宮", aliases: ["おいせさん", "いせじんぐう"] },
  { key: "伏見稲荷大社", aliases: ["おいなりさん", "ふしみいなり"] },
  { key: "明治神宮", aliases: ["めいじじんぐう"] },
  { key: "太宰府天満宮", aliases: ["だざいふ", "太宰府さん"] },
  { key: "大宰府天満宮", aliases: ["だざいふ"] },
  { key: "北野天満宮", aliases: ["きたのてんまんぐう"] },
  { key: "住吉大社", aliases: ["すみよっさん", "すみよしたいしゃ"] },
  { key: "鹿島神宮", aliases: ["かしまじんぐう"] },
  { key: "香取神宮", aliases: ["かとりじんぐう"] },
  { key: "宗像大社", aliases: ["むなかたたいしゃ"] },
  { key: "厳島神社", aliases: ["いつくしま", "嚴島神社"] },
  { key: "春日大社", aliases: ["かすがたいしゃ"] },
  { key: "大神神社", aliases: ["おおみわ", "三輪明神"] },
  { key: "鶴岡八幡宮", aliases: ["つるおかはちまんぐう"] },
  { key: "日光東照宮", aliases: ["にっこう"] },
  { key: "靖国神社", aliases: ["やすくに"] },
  { key: "水天宮", aliases: ["すいてんぐう"] },
  { key: "浅間神社", aliases: ["せんげん"] },
  { key: "八幡神社", aliases: ["はちまん"] },
  { key: "天満宮", aliases: ["てんまんぐう"] },
  { key: "稲荷神社", aliases: ["おいなり", "いなり"] },
  { key: "神明神社", aliases: ["しんめい"] },
];

/** 都道府県の表記（末尾の 都/府/県 を除いた形を含む） */
function prefectureKeys(pref: string): string[] {
  const p = compact(pref);
  if (!p) return [];
  if (p.length > 2 && /(都|府|県)$/.test(p)) return [p, p.slice(0, -1)];
  return [p];
}

/* ============================================================
   検索インデックス
   ============================================================ */

export type SearchContext = {
  deityNames: Map<string, string>;
  benefitNames: Map<string, string>;
};

type IndexRow = {
  s: ShrineV2;
  name: string;
  alias: string;
  /** 所在地の完全一致キー（都道府県・その短縮・市区町村・都道府県+市区町村・住所全体・区付き） */
  locExact: string[];
  /** 所在地の部分一致用（都道府県+市区町村+住所を連結したもの） */
  place: string;
  deity: string;
  benefit: string;
  desc: string;
};

type IndexItem = { label: string; key: string };

type SearchIndex = {
  rows: IndexRow[];
  names: IndexItem[];
  aliases: IndexItem[];
  prefs: IndexItem[];
  cities: IndexItem[];
  deities: IndexItem[];
  benefits: IndexItem[];
};

const indexCache = new WeakMap<ShrineV2[], SearchIndex>();

function stripMasterPrefix(id: string): string {
  return id.replace(/^[db]_/, "");
}

function nameOf(map: Map<string, string> | undefined, id: string): string {
  return map?.get(id) ?? stripMasterPrefix(id);
}

/** 住所から「市+区」の形を取り出す（例: 千葉市若葉区） */
function wardKey(pref: string, address: string, city: string): string {
  const a = compact(address);
  const p = compact(pref);
  let rest = a;
  if (p && rest.startsWith(p)) rest = rest.slice(p.length);
  if (rest.length > 2 && /(都|府|県)$/.test(rest.slice(0, 4))) {
    const m = /^(.{2,3}?[都府県])/.exec(rest);
    if (m && m[1].startsWith(rest.slice(0, 2))) rest = rest.slice(m[1].length);
  }
  const m = /^([^0-9]{1,6}?市[^0-9]{1,4}?区)/.exec(rest);
  if (!m) return "";
  const key = m[1];
  return key.startsWith(city) ? key : "";
}

function buildIndex(all: ShrineV2[], ctx: SearchContext): SearchIndex {
  const rows: IndexRow[] = [];
  const nameSet = new Map<string, string>();
  const aliasSet = new Map<string, string>();
  const prefSet = new Map<string, string>();
  const citySet = new Map<string, string>();
  const deitySet = new Map<string, string>();
  const benefitSet = new Map<string, string>();

  for (const s of all) {
    const name = compact(s.name ?? "");
    const aliasParts: string[] = [];
    for (const a of NAME_ALIASES) {
      if (name.includes(compact(a.key))) {
        for (const al of a.aliases) {
          aliasParts.push(compact(al));
          if (!aliasSet.has(compact(al))) aliasSet.set(compact(al), al);
        }
      }
    }
    const pref = s.prefecture ?? "";
    const pKeys = prefectureKeys(pref);
    const city = compact(effectiveCity(s));
    const addr = compact(s.address ?? "");
    const place = [pKeys.join(""), city, addr].filter(Boolean).join("|") + "|" + [...pKeys, city, addr].join(" ");
    const locExactList = new Set<string>();
    for (const k of pKeys) if (k) locExactList.add(k);
    if (city) {
      locExactList.add(city);
      for (const k of pKeys) locExactList.add(k + city);
    }
    if (addr) locExactList.add(addr);
    const wk = wardKey(pref, s.address ?? "", city);
    if (wk) locExactList.add(wk);

    const deityNames = (s.deities ?? []).map((id) => nameOf(ctx.deityNames, id)).filter(Boolean);
    const benefitNames = (s.benefits ?? []).map((id) => nameOf(ctx.benefitNames, id)).filter(Boolean);
    const deity = compact([...deityNames, s.main_deity ?? ""].join(" "));
    const benefit = compact(benefitNames.join(" "));
    const desc = compact(s.description ?? "");

    rows.push({
      s,
      name,
      alias: aliasParts.join(" "),
      locExact: Array.from(locExactList),
      place,
      deity,
      benefit,
      desc,
    });

    if (name && !nameSet.has(name)) nameSet.set(name, s.name);
    if (pref && !prefSet.has(compact(pref))) prefSet.set(compact(pref), pref);
    if (city && !citySet.has(city)) citySet.set(city, effectiveCity(s));
    for (const d of deityNames) if (!deitySet.has(compact(d))) deitySet.set(compact(d), d);
    for (const b of benefitNames) if (!benefitSet.has(compact(b))) benefitSet.set(compact(b), b);
  }

  const toItems = (m: Map<string, string>): IndexItem[] =>
    Array.from(m.entries()).map(([key, label]) => ({ key, label }));

  return {
    rows,
    names: toItems(nameSet),
    aliases: toItems(aliasSet),
    prefs: toItems(prefSet),
    cities: toItems(citySet),
    deities: toItems(deitySet),
    benefits: toItems(benefitSet),
  };
}

function getIndex(all: ShrineV2[], ctx: SearchContext): SearchIndex {
  const hit = indexCache.get(all);
  if (hit) return hit;
  const idx = buildIndex(all, ctx);
  indexCache.set(all, idx);
  return idx;
}

/* ============================================================
   検索
   ============================================================ */

/** 入力文字列を AND 検索のトークンへ分解（全角・半角スペース対応） */
function tokenize(query?: string): string[] {
  if (!query) return [];
  const parts = normalizeText(query).split(" ").map(compact).filter(Boolean);
  return Array.from(new Set(parts));
}

/** 1トークンがあたったフィールドの重み（0 = 不一致） */
function fieldScore(row: IndexRow, t: string): number {
  if (!t) return 0;
  // 1. 神社名の完全一致
  if (row.name === t) return 10000;
  // 3. 所在地の完全一致（地名検索では実際の所在を神社名の部分一致より優先）
  if (row.locExact.includes(t)) return 9200;
  // 2. 神社名・別名の部分一致
  if (row.name.startsWith(t)) return 7600;
  if (row.name.includes(t)) return 5600;
  if (row.alias.includes(t)) return 5200;
  // 4. 所在地の部分一致（住所・郡部・町丁目など）
  if (row.place.includes(t)) return 4200;
  // 5. 祭神・御利益
  if (row.deity.includes(t)) return 2400;
  if (row.benefit.includes(t)) return 2100;
  // 6. 由緒・歴史
  if (row.desc.includes(t)) return 500;
  return 0;
}

export type SearchSuggestion = {
  label: string;
  kind: "神社名" | "別名" | "都道府県" | "市区町村" | "御利益" | "祭神";
};

/** 入力中の検索候補（最後のトークンに一致するもの、最大10件） */
export function buildSuggestions(
  all: ShrineV2[],
  query: string,
  ctx: SearchContext,
  limit = 10,
): SearchSuggestion[] {
  const last = normalizeText(query).split(" ").filter(Boolean).pop() ?? "";
  const q = compact(last);
  if (!q) return [];
  const idx = getIndex(all, ctx);
  const out: SearchSuggestion[] = [];
  const seen = new Set<string>();

  const add = (items: IndexItem[], kind: SearchSuggestion["kind"], max: number) => {
    let taken = 0;
    const starts = items.filter((it) => it.key.startsWith(q));
    const others = items.filter((it) => !it.key.startsWith(q) && it.key.includes(q));
    for (const it of [...starts, ...others]) {
      if (taken >= max) break;
      const dedupe = `${kind}:${it.label}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      out.push({ label: it.label, kind });
      taken += 1;
    }
  };

  add(idx.names, "神社名", 5);
  add(idx.aliases, "別名", 3);
  add(idx.prefs, "都道府県", 2);
  add(idx.cities, "市区町村", 2);
  add(idx.benefits, "御利益", 2);
  add(idx.deities, "祭神", 2);
  return out.slice(0, limit);
}

/** 配列に対する検索（オフライン・デモ・フォールバックで共用） */
export function searchInArray(
  all: ShrineV2[],
  params: ShrineSearchParams,
  ctx: SearchContext,
  source: ShrineSearchResult["source"],
): ShrineSearchResult {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.max(1, Math.min(100, params.pageSize ?? DEFAULT_PAGE_SIZE));
  const tokens = tokenize(params.query);
  const near = params.near ?? null;

  const base = all.filter((s) => {
    if (params.prefecture && s.prefecture !== params.prefecture) return false;
    if (params.region && s.region !== params.region) return false;
    return true;
  });

  const distanceOf = (s: ShrineV2): number =>
    near ? distanceMeters(near, { latitude: s.latitude, longitude: s.longitude }) : 0;

  let rows: ShrineV2[];
  if (tokens.length > 0) {
    const idx = getIndex(all, ctx);
    const allowed = new Set(base.map((s) => s.id));
    const scored: Array<{ s: ShrineV2; score: number; d: number }> = [];
    for (const r of idx.rows) {
      if (!allowed.has(r.s.id)) continue;
      let total = 0;
      let ok = true;
      for (const t of tokens) {
        const sc = fieldScore(r, t);
        if (sc === 0) {
          ok = false;
          break;
        }
        total += sc;
      }
      if (ok) scored.push({ s: r.s, score: total, d: distanceOf(r.s) });
    }
    scored.sort(
      (a, b) =>
        b.score - a.score ||
        a.d - b.d ||
        a.s.name.localeCompare(b.s.name, "ja") ||
        a.s.id.localeCompare(b.s.id),
    );
    rows = scored.map((x) => x.s);
  } else if (near) {
    rows = base
      .map((s) => ({ s, d: distanceOf(s) }))
      .sort((a, b) => a.d - b.d || a.s.id.localeCompare(b.s.id))
      .map((x) => x.s);
  } else {
    rows = [...base].sort((a, b) => a.id.localeCompare(b.id));
  }

  const total = rows.length;
  const start = (page - 1) * pageSize;
  const items = rows.slice(start, start + pageSize);
  return { items, total, page, pageSize, hasMore: start + items.length < total, source };
}

/** ページ番号をリセットすべき変更か（フィルタ変更時） */
export function isFilterChange(prev: ShrineSearchParams, next: ShrineSearchParams): boolean {
  return (
    prev.query !== next.query ||
    prev.prefecture !== next.prefecture ||
    prev.region !== next.region ||
    Boolean(prev.near) !== Boolean(next.near)
  );
}
