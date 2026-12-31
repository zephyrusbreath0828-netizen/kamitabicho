/**
 * 収益化・運営情報の設定（v2.15.1）
 *
 * 方針: 基盤整備のみ。広告配信・課金は行わない。
 * - AdSense: 環境変数 NEXT_PUBLIC_ADSENSE_CLIENT が設定され、かつ ADSENSE.enabled が true のときだけ描画する。
 *   未設定なら AdSlot は何も描画しない（空白の広告枠で画面を圧迫しない）。
 * - Stripe: 決済コード・APIキー・商品IDは一切持たない。購入操作は存在しない。
 */

export const APP_VERSION = "2.15.1";

/* ---------------- 運営者・ブランド（v2.15.1 正式情報） ---------------- */

export const OPERATOR_INFO = {
  appName: "神旅帳",
  /** 開発・配信ブランド（法人ではなく個人運営のブランド） */
  brand: "BlueStamp",
  /** 実際の運営者 */
  name: "宮竹友孝",
  /** 運営形態 */
  entity: "個人運営",
  /** 公式問い合わせメール */
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "bluestamp.support@gmail.com",
  /** 公開URL */
  siteUrl: "https://kamitabicho.vercel.app/",
} as const;

/* ---------------- AdSense（導入予定） ---------------- */

export type AdSlotId =
  | "shrine-search-results"
  | "shrine-detail"
  | "benefits-zukan"
  | "deities-zukan"
  | "info-pages";

export const ADSENSE: {
  enabled: boolean;
  client: string;
  slots: Record<AdSlotId, { label: string; placement: string; avoid: string }>;
} = {
  /** 審査通過後に true へ。false の間は環境変数が設定されていても描画しない */
  enabled: false,
  client: process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "",
  /** 配置候補と禁止事項（設計メモ） */
  slots: {
    "shrine-search-results": {
      label: "神社検索結果",
      placement: "検索結果リストの最下部（ページ送りボタンの後ろ）",
      avoid: "参拝登録ボタン・お気に入りボタン・検索入力欄・タブバーの直近には置かない",
    },
    "shrine-detail": {
      label: "神社詳細ページ",
      placement: "ページ最下部（参拝履歴セクションの後ろ）",
      avoid: "参拝を記録するボタン・御朱印登録ボタンの直近には置かない",
    },
    "benefits-zukan": {
      label: "御利益図鑑",
      placement: "図鑑一覧の最下部",
      avoid: "詳細ダイアログ内の操作ボタンの直近には置かない",
    },
    "deities-zukan": {
      label: "祭神図鑑",
      placement: "図鑑一覧の最下部",
      avoid: "詳細ダイアログ内の操作ボタンの直近には置かない",
    },
    "info-pages": {
      label: "情報ページ（運営者情報・プレミアム案内など）",
      placement: "本文の末尾",
      avoid: "お問い合わせ導線・同意操作の直近には置かない",
    },
  },
};

/** 実際に広告タグを描画してよいか（v2.15.1 でも常に false） */
export function adsRenderable(slot: string): boolean {
  return ADSENSE.enabled && ADSENSE.client !== "" && slot in ADSENSE.slots;
}

/* ---------------- プレミアム会員（導入予定） ---------------- */

export const PREMIUM_PLAN = {
  name: "神旅帳プレミアム",
  priceJpy: 300,
  taxIncluded: true,
  billing: "月額",
  /** planned = 提供前。stripe を実装するまで purchaseEnabled は false のままにする */
  purchaseEnabled: false,
  statusLabel: "提供準備中（決済は未実装）",
} as const;

export type FeatureStatus = "available" | "planned";

export const FREE_FEATURES: Array<{ name: string; status: FeatureStatus; note?: string }> = [
  { name: "全国神社検索", status: "available", note: "20,260社（パック20,139社＋標準121社）" },
  { name: "高機能全文検索", status: "available", note: "神社名・地名・祭神・御利益・由緒、AND検索、表記揺れ、候補表示" },
  { name: "祭神・御利益図鑑", status: "available" },
  { name: "参拝記録", status: "available" },
  { name: "御朱印帳", status: "available" },
  { name: "神徳ポイント", status: "available" },
  { name: "基本的な実績機能", status: "available" },
  { name: "広告の表示", status: "planned", note: "導入予定（現在は広告を表示していません）" },
];

export const PREMIUM_FEATURES: Array<{ name: string; status: FeatureStatus; note?: string }> = [
  { name: "広告非表示", status: "planned", note: "広告配信の開始に合わせて提供" },
  { name: "参拝ルート作成", status: "planned" },
  { name: "詳細な参拝統計", status: "planned" },
  { name: "参拝記録のエクスポート", status: "planned" },
  { name: "高度な巡礼計画", status: "planned" },
];

/** プレミアム会員の権限フラグ（サーバー側でのみ変更する想定。クライアントからは書き込まない） */
export const PREMIUM_ENTITLEMENT_FIELDS = [
  "premium",
  "is_premium",
  "plan",
  "subscription",
  "subscriptions",
  "entitlements",
  "stripe_customer_id",
  "stripe_subscription_id",
] as const;

/* ---------------- お問い合わせ（v2.15.1: 公式窓口を設定） ---------------- */

export const CONTACT_INFO = {
  /** BlueStamp 公式問い合わせメール（環境変数で差し替え可能） */
  email: OPERATOR_INFO.email,
} as const;

export type ContactCategory = { id: string; label: string; subject: string; hint: string };

/**
 * 問い合わせ分類と件名。
 * 件名は Google Apps Script 側の分類（取り込み・振り分け）で使えるよう「【神旅帳】…」に統一する。
 * GAS・スプレッドシート側の設定は変更しない。
 */
export const CONTACT_CATEGORIES: ContactCategory[] = [
  {
    id: "shrine-fix",
    label: "神社情報の修正依頼",
    subject: "【神旅帳】神社情報修正",
    hint: "神社名・所在地・祭神・御利益などの誤り。神社名と都道府県、正しい内容、根拠（公式サイト等）をご記載ください。",
  },
  {
    id: "bug",
    label: "アプリの不具合",
    subject: "【神旅帳】不具合報告",
    hint: "発生した画面・操作・端末とOS・ブラウザ、表示されたメッセージをご記載ください。",
  },
  {
    id: "howto",
    label: "操作方法",
    subject: "【神旅帳】操作方法",
    hint: "お困りの操作と、お使いの端末（iPhone / Android / パソコン）をご記載ください。",
  },
  {
    id: "account",
    label: "アカウント関連",
    subject: "【神旅帳】アカウント関連",
    hint: "ログインできない、データが引き継がれない等。ログインに使ったメールアドレスをご記載ください。",
  },
  {
    id: "privacy",
    label: "個人情報の開示・訂正・削除",
    subject: "【神旅帳】個人情報関連",
    hint: "対象のデータと、ログインに使ったメールアドレスをご記載ください。本人確認のうえ対応します。",
  },
  {
    id: "ads",
    label: "広告関連",
    subject: "【神旅帳】広告関連",
    hint: "広告の表示内容・配置について。現在、広告は配信していません。",
  },
  {
    id: "premium",
    label: "プレミアム会員関連",
    subject: "【神旅帳】プレミアム会員",
    hint: "プレミアム会員の内容について。現在、お申し込み・決済は受け付けていません。",
  },
  {
    id: "other",
    label: "その他",
    subject: "【神旅帳】その他",
    hint: "上記に当てはまらないご意見・ご質問。",
  },
];
