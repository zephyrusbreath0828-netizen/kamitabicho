import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactActions } from "@/components/ui";
import {
  APP_VERSION,
  CONTACT_CATEGORIES,
  FREE_FEATURES,
  OPERATOR_INFO,
  PREMIUM_FEATURES,
  PREMIUM_PLAN,
} from "@/lib/monetization";

/**
 * 情報ページ（v2.15.1: BlueStamp 運営情報を反映）
 * /privacy /terms /about /contact /premium を1つのルートで配信する
 * （GitHub アップロード用のファイル数上限100を守るため。内容はページごとに切り替え）
 */

const UPDATED = "2027年1月1日";

const PAGES = {
  privacy: { title: "プライバシーポリシー", eyebrow: "PRIVACY", updated: UPDATED },
  terms: { title: "利用規約", eyebrow: "TERMS", updated: UPDATED },
  about: { title: "運営者情報", eyebrow: "ABOUT", updated: UPDATED },
  contact: { title: "お問い合わせ", eyebrow: "CONTACT", updated: UPDATED },
  premium: { title: "プレミアム会員のご案内", eyebrow: "PREMIUM", updated: UPDATED },
} as const;

type Slug = keyof typeof PAGES;
const SLUGS = Object.keys(PAGES) as Slug[];

export function generateStaticParams() {
  return SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = PAGES[slug as Slug];
  if (!page) return { title: "神旅帳" };
  return { title: `${page.title} | 神旅帳`, description: `神旅帳（BlueStamp運営）の${page.title}です。` };
}

/* ============================================================
   共通レイアウト
   ============================================================ */

function InfoLayout({ slug, children }: { slug: Slug; children: React.ReactNode }) {
  const page = PAGES[slug];
  return (
    <div>
      <header className="border-b border-washi-line bg-gradient-to-b from-paper to-washi px-4 pb-5 pt-6">
        <p className="text-[0.62rem] font-semibold tracking-[0.28em] text-kin">{page.eyebrow}</p>
        <h1 className="font-mincho mt-1 text-[1.5rem] font-semibold leading-tight text-sumi">{page.title}</h1>
        <p className="mt-1 text-[0.7rem] text-sumi-mute">
          神旅帳 v{APP_VERSION}・最終更新 {page.updated}
        </p>
      </header>
      <article className="space-y-4 px-4 py-5 text-[0.84rem] leading-relaxed text-sumi-soft">{children}</article>
      <footer className="border-t border-washi-line px-4 py-4">
        <nav aria-label="関連情報" className="flex flex-wrap justify-center gap-x-3 gap-y-1.5 text-[0.72rem] text-sumi-mute">
          <Link href="/premium">プレミアム会員</Link>
          <Link href="/about">運営者情報</Link>
          <Link href="/privacy">プライバシーポリシー</Link>
          <Link href="/terms">利用規約</Link>
          <Link href="/contact">お問い合わせ</Link>
        </nav>
        <p className="mt-2 text-center text-[0.62rem] text-sumi-mute">
          開発・配信：BlueStamp（個人運営）
        </p>
      </footer>
    </div>
  );
}

function Block({ heading, children }: { heading: string; children: React.ReactNode }) {
  return (
    <section className="wa-card px-4 py-4">
      <h2 className="font-mincho mb-2 text-[1rem] font-semibold text-sumi">{heading}</h2>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

/* ============================================================
   プライバシーポリシー
   ============================================================ */

function Privacy() {
  const mail = OPERATOR_INFO.email;
  return (
    <>
      <Block heading="1. 基本方針">
        <p>
          神旅帳（以下「本サービス」）は、<strong>BlueStamp</strong>（個人運営：<strong>宮竹友孝</strong>）が開発・運営しています。個人情報の保護に関する法律その他の関係法令を遵守し、利用者の情報を適切に取り扱います。本ポリシーは、本サービスが取得する情報、利用目的、保存先、管理方法を説明するものです。
        </p>
      </Block>
      <Block heading="2. 取得する情報">
        <p>本サービスは、機能の提供に必要な範囲で次の情報を取得します。</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Googleログイン情報</strong>：Googleアカウントでログインした場合、メールアドレス、表示名、プロフィール画像のURL、および Firebase Authentication が発行するユーザーIDを取得します。パスワードは取得しません。
          </li>
          <li>
            <strong>参拝記録</strong>：参拝した神社のID、参拝日時、登録時の位置情報（緯度・経度）、神社からの距離、メモなど、利用者が登録した内容。
          </li>
          <li>
            <strong>御朱印</strong>：利用者が撮影・アップロードした画像（Cloudinary に保存）と、神社ID・日付などの付随情報。
          </li>
          <li>
            <strong>お気に入り</strong>：お気に入りに登録した神社のID。
          </li>
          <li>
            <strong>実績・神徳ポイント</strong>：参拝記録などから算出される達成状況・ポイント。
          </li>
          <li>
            <strong>設定情報</strong>：表示設定など、利用者が選んだ設定。
          </li>
        </ul>
      </Block>
      <Block heading="3. 利用目的">
        <p>
          取得した情報は、ログイン状態の維持、参拝記録・御朱印・お気に入り・実績の表示と端末間の同期、現在地からの距離表示・半径検索・地図表示、不具合の調査と機能改善のためにのみ利用します。これら以外の目的で利用する場合は、あらかじめ同意を得るものとします。
        </p>
      </Block>
      <Block heading="4. 位置情報の利用">
        <p>
          現在地の情報は、現在地からの距離の計算、半径検索、地図の中心合わせのために利用します。参拝を記録するときは、登録時の位置情報（緯度・経度）と神社からの距離を参拝記録に保存します。現在地の取得は利用者の操作（参拝登録・距離検索・現在地ボタンなど）が行われたときに限られ、ブラウザの許可なく取得することはありません。位置情報の許可は端末の設定からいつでも取り消せ、許可しなくても本サービスの他の機能は利用できます。
        </p>
      </Block>
      <Block heading="5. 保存先と第三者サービス">
        <p>本サービスは次の外部サービスを利用しています。</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Firebase Authentication（Google）</strong>：ログイン認証。認証情報はブラウザ内に保存されます。
          </li>
          <li>
            <strong>Cloud Firestore（Google）</strong>：参拝記録・御朱印の情報・お気に入り・実績・設定の保存。保存先は利用者ごとの領域で、他人のデータは閲覧できません。
          </li>
          <li>
            <strong>Cloudinary</strong>：御朱印の画像の保存と配信。画像のURLのみを Firestore に保存します。
          </li>
          <li>
            <strong>Vercel</strong>：本サービスの配信。
          </li>
        </ul>
        <p>
          デモモードでは、データは利用者の端末内（ブラウザのストレージ）にのみ保存され、サーバーには送信されません。オフライン時も同様に端末内に保存し、オンライン復帰後に同期します。
        </p>
      </Block>
      <Block heading="6. Cookie 等の利用">
        <p>
          本サービスは、ログイン状態の維持と端末内データの保存のために、ブラウザの Cookie・localStorage・IndexedDB を使用します。これらは認証と機能提供のための必須のものです。現時点で、アクセス解析ツールや広告配信のための Cookie は使用していません。
        </p>
      </Block>
      <Block heading="7. Google AdSense の導入予定">
        <p>
          <strong>本サービスは現在、広告を配信していません。</strong>将来、Google AdSense を導入する予定です。導入後は、Google およびそのパートナーが Cookie 等を使用して、利用者の興味に応じた広告を表示することがあります。導入時には、広告配信に先立って必要な同意取得の仕組み（同意管理）を用意し、本ポリシーを更新してお知らせします。
        </p>
      </Block>
      <Block heading="8. 決済サービス（Stripe）の導入予定">
        <p>
          <strong>本サービスは現在、有料サービスおよび決済機能を提供していません。</strong>将来、プレミアム会員（月額300円・税込予定）の提供に伴い Stripe を利用した決済を導入する予定です。導入時には、カード情報等の決済情報は Stripe が取り扱い、本サービスはカード番号を取得・保存しません。導入時に本ポリシーを更新します。
        </p>
      </Block>
      <Block heading="9. 第三者への提供">
        <p>
          取得した情報は、法令に基づく場合、人の生命・身体・財産の保護に必要な場合、または利用者の同意がある場合を除き、第三者に提供しません。前項の外部サービスの利用は、機能提供に必要な範囲での委託または利用に該当します。
        </p>
      </Block>
      <Block heading="10. 個人情報の管理">
        <p>
          取得した情報は、利用者ごとのアクセス制御（Firestore セキュリティルール）により保護し、他の利用者が閲覧・変更できないようにしています。通信は HTTPS で暗号化されます。情報の取り扱いは運営者（宮竹友孝）が管理し、本サービスの運営上必要な範囲を超えて利用することはありません。
        </p>
      </Block>
      <Block heading="11. 開示・訂正・削除">
        <p>
          利用者は、マイページ等から参拝記録・御朱印・お気に入りを削除できます。アカウントに紐づくデータの開示・訂正・削除をご希望の場合は、<strong>BlueStamp お問い合わせ窓口</strong>（
          <a href={`mailto:${mail}?subject=${encodeURIComponent("【神旅帳】個人情報関連")}`} className="text-shu underline">
            {mail}
          </a>
          ）まで、件名を「【神旅帳】個人情報関連」としてご連絡ください。本人確認のうえ対応します。
        </p>
      </Block>
      <Block heading="12. ポリシーの改定">
        <p>
          本ポリシーは、法令の変更や機能の追加（広告・決済の導入を含む）に応じて改定することがあります。重要な変更を行う場合は、本ページでお知らせします。改定後の内容は、本ページに掲載した時点から適用されます。
        </p>
      </Block>
      <Block heading="13. お問い合わせ">
        <p>
          本ポリシーに関するお問い合わせは、BlueStamp お問い合わせ窓口（
          <a href={`mailto:${mail}?subject=${encodeURIComponent("【神旅帳】その他")}`} className="text-shu underline">
            {mail}
          </a>
          ）までご連絡ください。お問い合わせの分類と件名の書き方は <Link href="/contact" className="text-shu underline">お問い合わせ</Link> ページに記載しています。
        </p>
        <p className="text-[0.76rem] text-sumi-mute">
          運営：BlueStamp（個人運営：宮竹友孝）／最終更新：{UPDATED}
        </p>
      </Block>
    </>
  );
}

/* ============================================================
   利用規約
   ============================================================ */

function Terms() {
  const mail = OPERATOR_INFO.email;
  return (
    <>
      <Block heading="第1条（サービスの目的・提供者）">
        <p>
          神旅帳（以下「本サービス」）は、利用者が神社を訪れた記録（参拝記録）や御朱印を残し、神社・祭神・御利益を調べるための情報提供を目的とするアプリです。
        </p>
        <p>
          本サービスは、<strong>BlueStamp</strong>（開発・配信ブランド。法人ではなく個人運営）の運営者 <strong>宮竹友孝</strong> が提供します。
        </p>
      </Block>
      <Block heading="第2条（利用条件）">
        <p>
          利用者は、本規約に同意のうえ本サービスを利用するものとします。本サービスは<strong>現在、基本無料で利用できます</strong>。将来、広告の表示および有料のプレミアム会員を導入する予定ですが、現在は契約・決済の機能を提供していません。有料サービスを開始する場合は第10条に従います。
        </p>
      </Block>
      <Block heading="第3条（ユーザーアカウント）">
        <p>
          本サービスのアカウントは Google アカウントによるログインで作成されます。アカウントの管理は利用者の責任で行い、利用者のアカウントを通じて行われた行為は利用者の行為とみなします。デモモードではアカウントを作成せず、データは端末内にのみ保存されます。
        </p>
      </Block>
      <Block heading="第4条（禁止事項）">
        <ul className="list-disc space-y-1 pl-5">
          <li>法令または公序良俗に反する行為</li>
          <li>他の利用者または第三者の権利を侵害する行為</li>
          <li>本サービスの運営を妨害する行為、不正アクセス、データを不正に書き換える行為</li>
          <li>他人のアカウントを利用する行為</li>
          <li>本サービスのデータ（神社データ・画像等）を、権利者の許諾なく大量に取得・転用する行為</li>
        </ul>
      </Block>
      <Block heading="第5条（参拝記録・投稿データの取り扱い）">
        <p>
          利用者が登録した参拝記録・御朱印画像・お気に入り・メモ（以下「投稿データ」）の権利は利用者に留保されます。本サービスは、投稿データを本サービスの表示・同期・バックアップという目的の範囲でのみ利用します。利用者は、マイページ等から投稿データを削除できます。
        </p>
      </Block>
      <Block heading="第6条（神社情報の正確性について）">
        <p>
          本サービスに掲載する神社名・所在地・祭神・御利益・由緒などの情報は、公開情報や地図データをもとに作成しており、内容の正確性・完全性・最新性を保証するものではありません。誤りや変更（移転・合祀・名称変更など）が含まれる場合があります。
        </p>
        <p>
          <strong>実際に参拝される前に、必ず神社の公式情報や現地の表示をご確認ください。</strong>参拝時間・駐車場・お祭りの日程などは、神社へ直接お問い合わせください。情報の誤りは <Link href="/contact" className="text-shu underline">お問い合わせ</Link> からご連絡いただけます。
        </p>
      </Block>
      <Block heading="第7条（位置情報の利用）">
        <p>
          現在地の情報は、距離の表示・半径検索・地図表示のために利用します。詳細は <Link href="/privacy" className="text-shu underline">プライバシーポリシー</Link> に定めます。
        </p>
      </Block>
      <Block heading="第8条（サービスの変更・停止）">
        <p>
          本サービスの内容は、予告なく変更・追加・停止されることがあります。停止・終了する場合は、可能な範囲で本サービス上でお知らせします。利用者が登録したデータの取り出しについては、可能な範囲で協力します。
        </p>
      </Block>
      <Block heading="第9条（免責事項）">
        <p>
          本サービスの利用により生じた損害について、運営者の故意または重大な過失による場合を除き、運営者は責任を負いません。ただし、利用者が消費者契約法上の消費者である場合、同法その他の法令により認められる権利を制限するものではありません。
        </p>
      </Block>
      <Block heading="第10条（広告・有料サービス導入時の取り扱い）">
        <p>
          本サービスは現在、広告を配信しておらず、有料サービスも提供していません。将来、Google AdSense による広告の表示、およびプレミアム会員（月額300円・税込予定）を導入する予定です。
        </p>
        <p>
          有料サービスを開始する場合、料金・提供内容・解約方法・返金の条件を本ページおよびプレミアム会員案内ページに明記し、利用者の申込みにより契約が成立します。開始にあたっては、本規約を改定します。現在は申込み・決済の機能がないため、契約は成立しません。
        </p>
      </Block>
      <Block heading="第11条（規約の変更）">
        <p>
          本規約は、法令の変更や機能の追加に応じて変更されることがあります。変更する場合は本ページに掲載し、重要な変更は本サービス上でお知らせします。
        </p>
      </Block>
      <Block heading="第12条（お問い合わせ）">
        <p>
          本規約に関するお問い合わせは、BlueStamp お問い合わせ窓口（
          <a href={`mailto:${mail}?subject=${encodeURIComponent("【神旅帳】その他")}`} className="text-shu underline">
            {mail}
          </a>
          ）までご連絡ください。分類ごとの件名は <Link href="/contact" className="text-shu underline">お問い合わせ</Link> ページに記載しています。
        </p>
        <p className="text-[0.76rem] text-sumi-mute">
          提供者：BlueStamp（個人運営：宮竹友孝）／最終更新：{UPDATED}
        </p>
      </Block>
    </>
  );
}

/* ============================================================
   運営者情報
   ============================================================ */

function About() {
  const op = OPERATOR_INFO;
  const rows: Array<[string, string]> = [
    ["アプリ名", op.appName],
    ["開発・配信", op.brand],
    ["運営者", op.name],
    ["運営形態", op.entity],
    ["お問い合わせ", op.email],
    ["公開URL", op.siteUrl],
  ];
  return (
    <>
      <Block heading="アプリ名">
        <p className="font-mincho text-[1.05rem] font-semibold text-sumi">{op.appName}（かみたびちょう）</p>
        <p>全国の神社を調べ、参拝の記録と御朱印を残せる WEB アプリ（PWA）です。</p>
      </Block>
      <Block heading="BlueStamp について">
        <p>
          <strong>BlueStamp</strong> は、個人運営のアプリ開発・配信ブランドです。<strong>法人ではなく</strong>、運営者 <strong>宮竹友孝</strong> が個人として開発・運営しています。
        </p>
      </Block>
      <Block heading="サービス概要・開発目的">
        <p>
          神社を訪れた記録を御朱印帳のように残し、神社・祭神・御利益を調べて次の参拝につなげることを目的としています。全国20,260社の神社データを収録し、電波の届かない場所でも使えることを目指しています。
        </p>
      </Block>
      <Block heading="提供する機能">
        <ul className="list-disc space-y-1 pl-5">
          <li>全国神社検索（神社名・地名・市区町村・祭神・御利益・由緒、複数キーワードのAND検索、候補表示）</li>
          <li>参拝記録、御朱印帳、お気に入り</li>
          <li>神徳ポイントと実績</li>
          <li>祭神・御利益図鑑</li>
          <li>現在地からの距離検索・地図表示</li>
          <li>オフライン利用と端末間の同期</li>
        </ul>
      </Block>
      <Block heading="運営者情報">
        <dl className="divide-y divide-washi-line rounded-lg border border-washi-line">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-start gap-3 px-3 py-2">
              <dt className="w-24 shrink-0 text-[0.76rem] text-sumi-mute">{k}</dt>
              <dd className="text-[0.82rem] break-all text-sumi">{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[0.72rem] leading-relaxed text-sumi-mute">
          法人格のない個人運営のため、所在地・電話番号は公開していません。お問い合わせはメールでお願いします。
        </p>
      </Block>
      <Block heading="お問い合わせ窓口">
        <p>
          <a href={`mailto:${op.email}`} className="text-shu underline">
            {op.email}
          </a>
          （BlueStamp お問い合わせ窓口）。分類ごとの件名の付け方は <Link href="/contact" className="text-shu underline">お問い合わせ</Link> ページをご覧ください。
        </p>
      </Block>
      <Block heading="関連ページ">
        <p>
          <Link href="/privacy" className="text-shu underline">プライバシーポリシー</Link>
          ・
          <Link href="/terms" className="text-shu underline">利用規約</Link>
          ・
          <Link href="/premium" className="text-shu underline">プレミアム会員のご案内</Link>
        </p>
      </Block>
    </>
  );
}

/* ============================================================
   お問い合わせ
   ============================================================ */

function Contact() {
  const mail = OPERATOR_INFO.email;
  return (
    <>
      <Block heading="お問い合わせ先">
        <p>
          BlueStamp お問い合わせ窓口
          <br />
          <a href={`mailto:${mail}`} className="text-[0.95rem] font-semibold text-shu underline" data-contact-email>
            {mail}
          </a>
        </p>
        <p className="text-[0.76rem] text-sumi-mute">
          開発・配信：BlueStamp（個人運営：宮竹友孝）
        </p>
      </Block>
      <Block heading="お問い合わせの分類と件名">
        <p className="text-[0.78rem] text-sumi-mute">
          分類を選ぶと、件名が決まります。件名は「【神旅帳】…」の形式に揃えています。
        </p>
        <ContactActions email={mail} categories={CONTACT_CATEGORIES} />
      </Block>
      <Block heading="メールで送れない場合">
        <p>
          メールアプリが設定されていない端末では、上の「メールアドレスをコピー」でアドレスをコピーし、web メール（Gmail など）の宛先に貼り付けて送信してください。
        </p>
        <p className="text-[0.76rem] text-sumi-mute">
          パスワードやクレジットカード番号は書かないでください。いただいた情報はお問い合わせへの回答のためにのみ利用します。
        </p>
      </Block>
    </>
  );
}

/* ============================================================
   プレミアム会員
   ============================================================ */

function FeatureRow({ name, status, note }: { name: string; status: "available" | "planned"; note?: string }) {
  return (
    <li className="flex items-start gap-2 py-1.5">
      <span className="mt-[2px] shrink-0 text-[0.7rem]" aria-hidden>
        {status === "available" ? "✓" : "○"}
      </span>
      <div className="flex-1">
        <p className="text-[0.82rem] text-sumi">{name}</p>
        {note && <p className="text-[0.7rem] text-sumi-mute">{note}</p>}
      </div>
      <span className={`shrink-0 rounded-full border px-1.5 py-[1px] text-[0.58rem] ${status === "available" ? "border-mori/40 text-mori" : "border-kin/50 text-kin"}`}>
        {status === "available" ? "利用可能" : "提供予定"}
      </span>
    </li>
  );
}

function Premium() {
  return (
    <>
      <Block heading="プレミアム会員とは">
        <p>
          神旅帳の機能をすべて使える無料会員に加えて、広告非表示や参拝の計画・分析を拡張する有料の会員制度です。
        </p>
        <p className="font-mincho text-[1.1rem] font-semibold text-sumi">
          {PREMIUM_PLAN.name}：月額 {PREMIUM_PLAN.priceJpy}円（税込・予定）
        </p>
        <p className="rounded-xl border border-kin/40 bg-[rgba(168,137,79,0.1)] px-3 py-2 text-[0.78rem] leading-relaxed text-[#7a5f2c]">
          <strong>現在は提供前です。</strong>お申し込み・決済は受け付けていません（決済機能は未実装です）。下の料金は予定価格です。
        </p>
      </Block>
      <Block heading="無料会員の機能">
        <ul className="divide-y divide-washi-line">
          {FREE_FEATURES.map((f) => (
            <FeatureRow key={f.name} {...f} />
          ))}
        </ul>
      </Block>
      <Block heading="プレミアム会員で提供予定の機能">
        <ul className="divide-y divide-washi-line">
          {FREE_FEATURES.filter((f) => f.status === "available").map((f) => (
            <FeatureRow key={f.name} {...f} />
          ))}
          {PREMIUM_FEATURES.map((f) => (
            <FeatureRow key={f.name} {...f} />
          ))}
        </ul>
      </Block>
      <Block heading="ご案内">
        <button type="button" className="btn btn-outline w-full" disabled aria-disabled="true">
          {PREMIUM_PLAN.statusLabel}
        </button>
        <p className="mt-2 text-[0.72rem] leading-relaxed text-sumi-mute">
          提供開始時には、料金・提供内容・解約方法を本ページでお知らせします。お申し込みのボタンは、決済の仕組みを用意したうえで有効にします。
        </p>
      </Block>
      <Block heading="広告について">
        <p>
          無料会員の画面には、将来 Google AdSense による広告を表示する予定です（現在は表示していません）。プレミアム会員では広告を非表示にする予定です。
        </p>
      </Block>
    </>
  );
}

/* ============================================================
   ページ
   ============================================================ */

export default async function InfoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!SLUGS.includes(slug as Slug)) notFound();
  const key = slug as Slug;
  return (
    <InfoLayout slug={key}>
      {key === "privacy" && <Privacy />}
      {key === "terms" && <Terms />}
      {key === "about" && <About />}
      {key === "contact" && <Contact />}
      {key === "premium" && <Premium />}
      <p className="pt-1 text-center text-[0.62rem] text-sumi-mute">神旅帳 v{APP_VERSION}・BlueStamp</p>
    </InfoLayout>
  );
}
