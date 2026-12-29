/**
 * 市区町村名の解決（v2.14.3）
 *
 * 優先順位:
 *   1. 既存の city（登録済みの値は絶対に上書きしない）
 *   2. address に含まれる市区町村名の抽出（既存データからの取得）
 *   3. 別データ city-supplement.json（緯度経度 → 国土地理院 逆ジオコーディング）
 *
 * 禁止事項（守ること）:
 *   - 神社名・由緒からの住所推測はしない
 *   - 根拠のない市区町村名を生成しない
 *   - 既存の address / city を書き換えない（ランタイムの解決のみ）
 *   - 神社ID・既存データの関連付けを変更しない
 */
import supplementJson from "@/data/packs/city-supplement.json";

type SupplementFile = {
  meta: {
    version: number;
    method: string;
    source: string;
    source_url: string;
    attribution: string;
    generated_at: string;
    note: string;
  };
  entries: Record<string, string>;
};

const SUPPLEMENT = supplementJson as unknown as SupplementFile;

/** 補完データの出典・生成方法（レポート・画面表示用） */
export const CITY_SUPPLEMENT_META = SUPPLEMENT.meta;

/** 補完データの件数 */
export const CITY_SUPPLEMENT_COUNT = Object.keys(SUPPLEMENT.entries ?? {}).length;

/** 緯度経度からの補完で得た市区町村名（既存 city が空の神社のみ収録） */
export function supplementedCityOf(id: string): string {
  return SUPPLEMENT.entries?.[id] ?? "";
}

export const CITY_SUPPLEMENT_ATTRIBUTION =
  "市区町村名の補完: 国土地理院 逆ジオコーディング（mreversegeocoder.gsi.go.jp）";

const PREF_PREFIX = /^(北海道|.{2,3}?[都府県])\s*/;

function clean(s: string | undefined): string {
  return (s ?? "").normalize("NFKC").replace(/\s+/g, " ").trim();
}

/**
 * 住所文字列から市区町村名を取り出す（取れない場合は空文字）
 * 例: 「千葉県 千葉市若葉区小倉町1」→ 千葉市 / 「東京都 千代田区丸の内」→ 千代田区
 *     「山形県 飽海郡遊佐町上蕨岡」→ 遊佐町 / 「北海道 札幌市 4」→ 札幌市
 */
export function deriveCityFromAddress(prefecture: string, address?: string): string {
  let a = clean(address);
  if (!a) return "";
  const pref = clean(prefecture);

  // 先頭の都道府県名を除去（都道府県が重複している住所も最大2回まで除去）
  for (let i = 0; i < 2; i++) {
    const m = PREF_PREFIX.exec(a);
    if (!m) break;
    // 都道府県名が想定外に長い場合は誤検出を避けるため中断
    if (m[1].length > 4 || (pref && m[1] !== pref && !m[1].startsWith(pref.slice(0, 2)))) {
      if (i === 0) {
        // 先頭が別の都道府県名でも、住所側の記載を優先して除去する（矛盾はレポートで別途検出）
      }
    }
    a = a.slice(m[0].length).trim();
  }
  if (!a) return "";

  // 番地以降（数字以降）は市区町村判定に使わない
  const d = a.search(/[0-9０-９]/);
  const head = (d >= 0 ? a.slice(0, d) : a).trim();
  if (!head) return "";

  // 政令指定都市の区: 「千葉市若葉区」→ 市名
  let m = /^([^0-9０-９\s]{1,6}?市)([^0-9０-９\s]{1,4}?区)/.exec(head);
  if (m) return m[1];

  // 特別区: 「千代田区」
  m = /^([^0-9０-９\s]{1,4}?区)/.exec(head);
  if (m) return m[1];

  // 郡部: 「飽海郡遊佐町」→ 遊佐町（郡名は付けない。既存 city の表記に合わせる）
  m = /^[^0-9０-９\s]{1,8}?郡([^0-9０-９\s]{1,8}?[市町村])/.exec(head);
  if (m) return m[1];

  // 市町村: 「廿日市市」のように市名の末尾が市・町・村と重なる場合は続きも含める
  m = /^([^0-9０-９\s]{1,8}?[市町村])/.exec(head);
  if (m) {
    let name = m[1];
    const nxt = head.slice(name.length, name.length + 1);
    if (nxt === "市" || nxt === "町" || nxt === "村") name += nxt;
    return name;
  }
  return "";
}

type CitySource = { id: string; prefecture?: string; city?: string; address?: string };

/**
 * 検索・表示に使う市区町村名。
 * 既存 city → 住所からの抽出 → 別データ（逆ジオコーディング）の順。
 */
export function effectiveCity(s: CitySource): string {
  const own = (s.city ?? "").trim();
  if (own) return own;
  return deriveCityFromAddress(s.prefecture ?? "", s.address) || supplementedCityOf(s.id);
}

/** 市区町村名の根拠（データ品質レポート・管理用） */
export function citySourceOf(s: CitySource): "city" | "address" | "supplement" | "none" {
  if ((s.city ?? "").trim()) return "city";
  if (deriveCityFromAddress(s.prefecture ?? "", s.address)) return "address";
  if (supplementedCityOf(s.id)) return "supplement";
  return "none";
}
