// Copy for the home page in English and Japanese. Detail pages keep their own text.
export type Lang = 'en' | 'ja'

type Text = Record<Lang, string>

export const person = {
  name: 'Hinata Kurashina',
  handle: 'h.kurashina',
  githubUrl: 'https://github.com/hina-kura49',
  xUrl: 'https://x.com/hkurashina49',
  instagramUrl: 'https://www.instagram.com/hina_kura49/',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61597175063829',
  email: 'h.kurashina49@gmail.com',
}

export const nav: { id: string; label: Text }[] = [
  { id: 'about', label: { en: 'About', ja: 'About' } },
  { id: 'security', label: { en: 'Security', ja: 'Security' } },
  { id: 'projects', label: { en: 'Projects', ja: 'Projects' } },
  { id: 'reflex', label: { en: 'Reflex', ja: 'Reflex' } },
  { id: 'open-source', label: { en: 'Open Source', ja: 'Open Source' } },
  { id: 'translate', label: { en: 'Translate', ja: 'Translate' } },
  { id: 'contact', label: { en: 'Contact', ja: 'Contact' } },
]

export const hero = {
  status: { en: 'Available for opportunities', ja: 'お仕事のご相談を受け付けています' },
  // Each line is [before, accent, after]; the accent is drawn in brand colors, one color per letter.
  title: {
    en: [['Security engineer who', '', ''], ['builds tools you ', 'actually use', '.']],
    ja: [['', '毎日使える', '道具をつくる、'], ['セキュリティ\u200bエンジニア。', '', '']],
  } as Record<Lang, [string, string, string][]>,

  lead: {
    en: 'A security researcher and engineer who loves building, breaking, and hardening systems — from hardware and firmware to software.',
    ja: 'ハードウェアやファームウェアからソフトウェアまで、システムをつくり、壊し、より強くすることが好きなセキュリティリサーチャー・エンジニアです。',
  },
  primary: { en: 'View My Work', ja: '作品を見る' },
  secondary: { en: 'Contact Me', ja: 'お問い合わせ' },
}

// My company, shown as a large card right under the hero.
export const reflex = {
  label: { en: 'Company', ja: 'Company' },
  role: { en: 'Founder & CEO', ja: '代表' },
  name: 'Reflex Hardware Security',
  url: 'https://reflex-hs.jp',
  logo: '/images/logos/org-reflex.svg',
  heading: {
    en: 'Hardware security for Physical AI',
    ja: 'Physical AI のハードウェアセキュリティ',
  },
  body: {
    en: 'I founded Reflex Hardware Security to test robots, drones, edge AI and IoT devices from the real hardware and firmware up — debug ports, update mechanisms and on-device AI models — and to help makers prepare for the EU Cyber Resilience Act.',
    ja: 'ロボット・ドローン・エッジ AI・IoT 機器を、実機とファームウェアから診断する会社を立ち上げました。デバッグの口、更新の仕組み、機器の中の AI モデルまで確かめ、EU サイバーレジリエンス法（CRA）への備えを手伝います。',
  },
  points: [
    { en: 'Firmware & embedded devices', ja: 'ファームウェア・組込み機器' },
    { en: 'Robots, drones, edge AI', ja: 'ロボット・ドローン・エッジ AI' },
    { en: 'EU CRA readiness', ja: 'EU CRA への備え' },
  ],
  catch: { en: ['Securing Physical AI,', 'from the implementation up.'], ja: ['Physical AI の', '安全性を、実装から。'] },
  cardCta: { en: 'Visit website', ja: 'HP を見る' },
  cta: { en: 'Visit reflex-hs.jp', ja: 'reflex-hs.jp を見る' },
}

// Vulnerability reports by vendor, shown in the home band and on /case-study.
// Details of these reports are not published.
export const securityBand = {
  label: { en: 'Security Research', ja: 'セキュリティリサーチ' },
  note: { en: 'Reported vulnerabilities at Google, GitLab, ASUS, and more.', ja: 'Google・GitLab・ASUS などに脆弱性を報告しています。' },
  companies: { en: 'Companies', ja: '企業' },
  oss: { en: 'Open source', ja: 'オープンソース' },
  total: { en: 'reports', ja: '件の報告' },
  unit: { en: 'Reports ×', ja: '報告 ' },
  unitAfter: { en: '', ja: ' 件' },
  // count: added to the total. showCount: false hides the ×N badge.
  // wordmark: the logo already spells the name, so the name text is not shown.
  vendors: [
    { id: 'google', name: 'Google', count: 1, logo: '/images/logos/google.svg' },
    { id: 'gemini', name: 'Gemini', count: 2, logo: '/images/logos/gemini.svg', showCount: false },
    { id: 'gitlab', name: 'GitLab', count: 4, logo: '/images/logos/gitlab.svg', showCount: false },
    { id: 'meta', name: 'Meta', count: 2, logo: '/images/logos/meta.svg' },
    { id: 'asus', name: 'ASUS', count: 1, logo: '/images/logos/asus.svg', showCount: false, wordmark: true },
    { id: 'openai', name: 'OpenAI', count: 1, logo: '/images/logos/openai.png' },
    { id: 'elecom', name: 'ELECOM', count: 1, logo: '/images/logos/elecom.svg', showCount: false, wordmark: true },
    { id: 'line', name: 'LINE', count: 2, logo: '/images/logos/line.svg' },
    { id: 'buffalo', name: 'Buffalo', count: 1, logo: '/images/logos/buffalo.svg', showCount: false, wordmark: true },
  ] as Vendor[],
}

type Vendor = { id: string; name: string; count: number; logo: string; showCount?: boolean; wordmark?: boolean }

// OSS projects with submitted reports (tracked in Linear MYT: submitted / triage / in review / accepted).
// Logos: the project's own logo, Simple Icons (CC0), or the organization's GitHub avatar.
// Personal projects without a logo show the logo of their language (lang-*.svg).
export const ossResearch: { id: string; name: string; logo?: string; counted?: boolean}[] = [
  { id: 'dokku', name: 'Dokku', logo: '/images/logos/dokku.png' },
  { id: 'dokploy', name: 'Dokploy', logo: '/images/logos/dokploy.png' },
  { id: 'arcane', name: 'Arcane', logo: '/images/logos/arcane.png' },
  // Same report as OpenAI in the company row, so it is not counted twice.
  { id: 'codex', name: 'Codex', logo: '/images/logos/codex.png', counted: false },
  { id: 'maxun', name: 'Maxun', logo: '/images/logos/maxun.png' },
  { id: 'apitable', name: 'APITable', logo: '/images/logos/apitable.png' },
  { id: 'komodo', name: 'Komodo', logo: '/images/logos/komodo.png' },
  { id: 'morphik', name: 'Morphik', logo: '/images/logos/morphik.png' },
  { id: 'supabase-mcp', name: 'Supabase MCP', logo: '/images/logos/supabase.svg' },
  { id: 'khoj', name: 'Khoj', logo: '/images/logos/khoj.png' },
  { id: 'homarr', name: 'Homarr', logo: '/images/logos/homarr.png' },
  { id: 'tinyauth', name: 'Tinyauth', logo: '/images/logos/tinyauth.png' },
  { id: 'shaarli', name: 'Shaarli', logo: '/images/logos/shaarli.png' },
  { id: 'lemmy', name: 'Lemmy', logo: '/images/logos/lemmy.png' },
  { id: 'readeck', name: 'Readeck', logo: '/images/logos/readeck.png' },
  { id: 'linkace', name: 'LinkAce', logo: '/images/logos/linkace.svg' },
  { id: 'qsv', name: 'qsv', logo: '/images/logos/qsv.png' },
  { id: 'antirion', name: 'antirion', logo: '/images/logos/lang-rust.svg' },
  { id: 'qdata', name: 'qData', logo: '/images/logos/qdata.png' },
  { id: 'tinyexr', name: 'tinyexr', logo: '/images/logos/lang-c.svg' },
  { id: 'bitpacking', name: 'bitpacking', logo: '/images/logos/bitpacking.png' },
  { id: 'jam-codec', name: 'jam-codec', logo: '/images/logos/jam-codec.png' },
  { id: 'bincode-next', name: 'bincode-next', logo: '/images/logos/bincode-next.png' },
  { id: 'fontdue', name: 'fontdue', logo: '/images/logos/lang-rust.svg' },
  { id: 'zune-png', name: 'zune-png', logo: '/images/logos/lang-rust.svg' },
  { id: 'desert', name: 'desert', logo: '/images/logos/lang-rust.svg' },
  { id: 'yaxpeax', name: 'yaxpeax-x86', logo: '/images/logos/lang-rust.svg' },
]

// Penetration testing clients (listed with each company's permission). Logos only, no names.
export const clients = {
  label: { en: 'Penetration Testing', ja: 'ペネトレーションテスト' },
  heading: { en: 'Trusted to test web, mobile and applications', ja: 'Web・スマホアプリ・アプリケーションの診断を任されています' },
  note: { en: 'Trusted by companies for penetration testing of web apps, mobile apps and other applications.', ja: '企業の Web アプリ・スマホアプリ・アプリケーションのペネトレーションテストを担当しています。' },
  unit: { en: 'companies', ja: '社' },
  items: [
    { id: 'c01', logo: '/images/clients/c01.png' },
    { id: 'c02', logo: '/images/clients/c02.png' },
    { id: 'c03', logo: '/images/clients/c03.png' },
    { id: 'c04', logo: '/images/clients/c04.png' },
    { id: 'c05', logo: '/images/clients/c05.png' },
    { id: 'c06', logo: '/images/clients/c06.png' },
    { id: 'c07', logo: '/images/clients/c07.png' },
    { id: 'c08', logo: '/images/clients/c08.png' },
    { id: 'c09', logo: '/images/clients/c09.png' },
    { id: 'c10', logo: '/images/clients/c10.png' },
    { id: 'c11', logo: '/images/clients/c11.png' },
    { id: 'c12', logo: '/images/clients/c12.png' },
    { id: 'c13', logo: '/images/clients/c13.png' },
    { id: 'c14', logo: '/images/clients/c14.png' },
    { id: 'c15', logo: '/images/clients/c15.png' },
    { id: 'c16', logo: '/images/clients/c16.png' },
  ] as { id: string; logo: string }[],
}

export const about = {
  title: { en: 'About Me', ja: 'About Me' },
  body: {
    en: "I'm a security researcher and engineer with a strong foundation in low-level systems and open source. I enjoy exploring the deepest layers of a system — from hardware and firmware to the OS, networks, and application logic — and turning that knowledge into real-world impact. I'm the founder and CEO of Reflex Hardware Security, a hardware security company for Physical AI, and I also lead a business at a startup.",
    ja: '低レイヤ・システム・オープンソースを土台にしたセキュリティリサーチャー・エンジニアです。ハードウェアやファームウェアから OS、ネットワーク、アプリケーションのロジックまで、システムの深い層を探り、その知識を現実の成果につなげることが好きです。Physical AI のハードウェアセキュリティの会社 Reflex Hardware Security を立ち上げ、代表を務めています。あわせて、スタートアップで事業責任者も務めています。',
  },
  tags: ['Rust', 'Security', 'Malware Analysis', 'Incident Response', 'Linux', 'Distributed Systems', 'Web Development', 'Open Source', 'System Design'],
  nowTitle: { en: 'Now', ja: 'Now' },
  now: [
    { role: { en: 'Founder & CEO', ja: '代表' }, place: { en: 'Reflex Hardware Security · since 2026', ja: 'Reflex Hardware Security・2026 年〜' } },
    { role: { en: 'Business Lead', ja: '事業責任者' }, place: { en: 'A startup · since 2026', ja: 'スタートアップ・2026 年〜' } },
    { role: { en: 'Software Engineer', ja: 'ソフトウェアエンジニア' }, place: { en: 'Web & mobile, full-stack', ja: 'Web・モバイル、フルスタック' } },
    { role: { en: 'Vulnerability Researcher', ja: '脆弱性リサーチャー' }, place: { en: 'Open source & companies', ja: 'オープンソース・企業への報告' } },
    { role: { en: 'Incident Response & Malware Analysis', ja: 'インシデント対応・マルウェア解析' }, place: { en: 'Compromised websites (WordPress, PHP)', ja: 'WordPress などの Web サイト' } },
    { role: { en: 'Rust compiler contributor', ja: 'Rust コンパイラのコントリビューター' }, place: { en: 'rust-lang/rust', ja: 'rust-lang/rust' } },
  ],
}

export const featured = {
  title: { en: 'Projects', ja: 'Projects' },
  note: { en: 'Tools I build and use every day.', ja: '自分でつくって、毎日使っている道具。' },
  soon: { en: 'Coming soon', ja: '近日公開' },
  // Big cards with a live preview, two per row.
  items: [
    {
      id: 'ccbar',
      icon: '/images/projects/ccbar-icon.png',
      url: 'https://github.com/hina-kura49/ccbar',
      media: { kind: 'scene', scene: 'ccbar' },
      tags: { en: ['Developer tool', 'macOS'], ja: ['開発者ツール', 'macOS'] },
      title: { en: 'ccbar — Your Claude Code limit, always in sight', ja: 'ccbar — Claude Code の残りを、いつも目の端に' },
      roles: { en: ['Menu bar app', 'Reset notifications', 'Swift · Rust'], ja: ['メニューバーのアプリ', '回復の通知', 'Swift・Rust'] },
    },
    {
      id: 'agent-door',
      icon: '/images/projects/agent-door-icon.svg',
      url: 'https://github.com/hina-kura49/agent-door',
      media: { kind: 'scene', scene: 'agentdoor' },
      // ccblind (finds AI signatures in commits before a push) is being merged into agent-door.
      note: { en: 'Push guard (coming soon) — ccblind is moving in', ja: 'Push guard（近日公開）— ccblind を取り込み中' },
      tags: { en: ['Security tool', 'macOS'], ja: ['セキュリティツール', 'macOS'] },
      title: { en: 'agent-door — A local guard for AI coding agents', ja: 'agent-door — AI エージェントの出入り口に、手元の番人を' },
      roles: { en: ['Menu bar app', 'Asks before it blocks', 'MCP check-up', 'Rust · Swift'], ja: ['メニューバーのアプリ', '止める前に聞く', 'MCP の健康診断', 'Rust・Swift'] },
    },
    {
      id: 'hue',
      icon: '/images/projects/hue-icon.png',
      url: 'https://github.com/hina-kura49/hue',
      media: { kind: 'scene', scene: 'hue' },
      tags: { en: ['Customization', 'macOS'], ja: ['カスタマイズ', 'macOS'] },
      title: { en: 'Hue — Recolor and unify your Mac app icons', ja: 'Hue — Mac のアイコンを、好きな色と見た目にそろえる' },
      roles: { en: ['Liquid Glass styles', 'Desktop widgets', 'Undo anytime', 'Swift · SwiftUI'], ja: ['Liquid Glass の見た目', 'デスクトップのウィジェット', 'いつでも元に戻せる', 'Swift・SwiftUI'] },
    },
    {
      id: 'hwntools',
      icon: '/images/projects/hwntools-icon.svg',
      url: 'https://github.com/reflex-hs/hwntools',
      media: { kind: 'scene', scene: 'hwntools' },
      // Built at Reflex Hardware Security (my company); the scene uses Reflex's own illustration and palette.
      brand: { logo: '/images/logos/org-reflex.svg', text: { en: 'A Reflex Hardware Security project · authorized use only', ja: 'Reflex Hardware Security の道具 · 許可された機器の診断用' } },
      tags: { en: ['Hardware security', 'Python · CLI'], ja: ['ハードウェアセキュリティ', 'Python・CLI'] },
      title: { en: 'hwntools — pwntools for hardware', ja: 'hwntools — ハードウェアのための pwntools' },
      roles: { en: ['UART · U-Boot · JTAG · SPI flash', 'Firmware triage', 'Simulator, no board needed', 'Python'], ja: ['UART・U-Boot・JTAG・SPI フラッシュ', 'ファームウェアの一次診断', '実機なしで試せる模擬機', 'Python'] },
    },
  ] as {
    id: string; icon: string; url: string; soon?: boolean; note?: Record<Lang, string>; brand?: { logo: string; text: Record<Lang, string> }
    media: { kind: 'gif'; src: string } | { kind: 'video'; src: string; poster: string } | { kind: 'scene'; scene: 'jot' | 'ccbar' | 'agentdoor' | 'hue' | 'liwin' | 'unforge' | 'check' | 'trail' | 'wpware' | 'hwntools' }
    tags: Record<Lang, string[]>; title: Record<Lang, string>; roles: Record<Lang, string[]>
  }[],
}

// Smaller projects: one row each (icon, name, one line). Projects without an icon show their initial.
export const moreProjects = {
  title: { en: 'More projects', ja: 'そのほかの作品' },
  items: [
    {
      id: 'jot', name: 'Jot', icon: '/images/projects/jot-icon.png', url: 'https://github.com/hina-kura49/jot',
      line: { en: 'Local-first Markdown notes: plain .md files, block editor, Vim mode.', ja: '手元の .md ファイルで書く Markdown ノート。ブロックエディタと Vim モード。' },
    },
    {
      id: 'wpware', name: 'WPware', icon: '/images/projects/wpware-icon.svg', url: 'https://github.com/hina-kura49/wpware',
      line: { en: 'Finds web shells, backdoors and tampering in WordPress. Read-only.', ja: 'WordPress に仕込まれた Web シェル・裏口・改ざんを探す。読むだけ。' },
    },
    {
      id: 'check', name: 'RustSecJP check', icon: '/images/logos/org-rustsecjp.png', url: 'https://github.com/RustSecJP/check',
      line: { en: 'Checks Cargo.lock against RustSec and RustSecJP records, in Japanese.', ja: 'Cargo.lock を RustSec と RustSecJP の記録に照らして、日本語で知らせる。' },
    },
    {
      id: 'acrun', name: 'acrun', icon: '/images/projects/list/acrun.svg', url: 'https://github.com/hina-kura49/acrun',
      line: { en: 'Fetch AtCoder samples, test locally, get ready to submit. Neovim-ready.', ja: 'AtCoder の例を取ってきて手元で試し、提出の準備まで。Neovim から使える。' },
    },
    {
      id: 'mekiki', name: 'Mekiki', icon: '/images/projects/mekiki-icon.svg', url: 'https://github.com/reflex-hs/mekiki',
      line: { en: 'A desktop app that shows what is inside a Rust binary: crates, disassembly, decompiler.', ja: 'Rust のバイナリの中身を見るデスクトップアプリ。crate ごとの関数・逆アセンブル・逆コンパイル。' },
    },
    {
      id: 'liwin', name: 'liwin', icon: '/images/projects/liwin-icon.svg', url: 'https://github.com/hina-kura49/liwin',
      line: { en: 'i3-style tiling for GNOME, driven by the keyboard.', ja: 'GNOME に、キーボードで操る i3 風のタイル配置を。' },
    },
    {
      id: 'sta', name: 'sta.', icon: '/images/projects/list/sta.png', url: 'https://github.com/hina-kura49/sta.',
      badge: { en: 'App Store (coming soon)', ja: 'App Store（近日公開）' },
      line: { en: 'Pick a subject, then scan. A simple iOS app for class handouts.', ja: '科目を選んで、撮るだけ。学生向けの iOS の資料整理アプリ。' },
    },
  ] as { id: string; name: string; icon?: string; url: string; badge?: Record<Lang, string>; line: Record<Lang, string> }[],
}

export const organizations = {
  title: { en: 'Organizations', ja: 'Organizations' },
  note: { en: 'Organizations I founded and run.', ja: '自分で立ち上げ、動かしている組織。' },
  founder: { en: 'Founder', ja: '創設者' },
  items: [
    {
      id: 'rustsecjp', name: 'RustSecJP', logo: '/images/logos/org-rustsecjp.png', url: 'https://github.com/RustSecJP',
      description: { en: 'An unofficial Japanese community for Rust security: translations, incident records and tools.', ja: 'Rust のセキュリティを日本語で。翻訳・事件の記録・道具をつくる非公式のコミュニティ。' },
    },
    {
      id: 'minusone', name: 'MinusOne', logo: '/images/logos/org-minusone.png', url: 'https://github.com/0xFF-MinusOne',
      description: { en: 'An independent white-hat initiative for vulnerability response that does not depend on private companies.', ja: '民間企業にたよらない脆弱性対策を進める、独立したホワイトハットの取り組み。' },
    },
    {
      id: 'reflex', name: 'Reflex Hardware Security', logo: '/images/logos/org-reflex.svg', url: 'https://reflex-hs.jp',
      description: { en: 'A hardware security company for Physical AI: firmware, embedded devices and on-device AI. I am the CEO.', ja: 'Physical AI のハードウェアセキュリティの会社。ファームウェア・組込み機器・オンデバイス AI を診断します。代表を務めています。' },
    },
  ],
}

// Unofficial Japanese translations. Icons are the upstream organization's or author's GitHub avatar.
export const translations = {
  title: { en: 'Translate', ja: 'Translate' },
  note: { en: 'Unofficial Japanese translations of security docs and courses.', ja: 'セキュリティの文書と講座の、非公式な日本語訳。' },
  groups: [
    { org: 'RustSecJP', label: 'Rust security', items: [
      { repo: 'nomicon-ja', title: 'The Rustonomicon', icon: '/images/translate/rust-lang.png' },
      { repo: 'unsafe-code-guidelines-ja', title: 'Unsafe Code Guidelines', icon: '/images/translate/rust-lang.png' },
      { repo: 'exploit-mitigations-ja', title: 'Exploit Mitigations', icon: '/images/translate/rust-lang.png' },
      { repo: 'rust-security-advisories-ja', title: 'Rust security advisories', icon: '/images/translate/rust-lang.png' },
      { repo: 'trusted-publishing-ja', title: 'Trusted Publishing', icon: '/images/translate/rust-lang.png' },
      { repo: 'miri-ja', title: 'Miri', icon: '/images/translate/rust-lang.png' },
      { repo: 'rust-guide-ja', title: 'Secure Rust Guidelines (ANSSI)', icon: '/images/translate/ANSSI-FR.png' },
      { repo: 'rust-guidelines-ja', title: 'Pragmatic Rust Guidelines', icon: '/images/translate/microsoft.png' },
      { repo: 'advisory-db-ja', title: 'RustSec advisory-db', icon: '/images/translate/rustsec.png' },
      { repo: 'cargo-vet-ja', title: 'cargo-vet', icon: '/images/translate/mozilla.png' },
      { repo: 'cargo-deny-ja', title: 'cargo-deny', icon: '/images/translate/EmbarkStudios.png' },
      { repo: 'supply-chain-tools-ja', title: 'cargo-auditable & cargo-crev', icon: '/images/translate/rust-secure-code.png' },
      { repo: 'unsafe-tools-ja', title: 'cargo-careful & cargo-geiger', icon: '/images/translate/geiger-rs.png' },
      { repo: 'kani-ja', title: 'Kani Rust Verifier', icon: '/images/translate/model-checking.png' },
      { repo: 'verus-ja', title: 'Verus', icon: '/images/translate/verus-lang.png' },
      { repo: 'safety-critical-rust-coding-guidelines-ja', title: 'Safety-Critical Rust Guidelines', icon: '/images/translate/rustfoundation.png' },
      { repo: 'package-repository-security-ja', title: 'Securing Software Repositories', icon: '/images/translate/ossf.png' },
    ] },
    { org: '0xFF-MinusOne', label: 'Offensive security', items: [
      { repo: 'testing-handbook-ja', title: 'Testing Handbook', icon: '/images/translate/trailofbits.png' },
      { repo: 'fuzzing101-ja', title: 'Fuzzing101', icon: '/images/translate/githubsecuritylab.png' },
      { repo: 'ost2-arch1001-ja', title: 'OST2 Arch1001: x86-64 Assembly', icon: '/images/translate/ost2.png' },
      { repo: 'how2heap-ja', title: 'how2heap', icon: '/images/translate/shellphish.png' },
      { repo: 'pwntools-docs-ja', title: 'pwntools docs', icon: '/images/translate/Gallopsled.png' },
      { repo: 'pwntools-tutorial-ja', title: 'pwntools tutorial', icon: '/images/translate/Gallopsled.png' },
      { repo: 'pwntools-api-ja', title: 'pwntools API', icon: '/images/translate/Gallopsled.png' },
      { repo: 'MBE-ja', title: 'Modern Binary Exploitation', icon: '/images/translate/RPISEC.png' },
      { repo: 'Malware-lectures-ja', title: 'RPISEC Malware', icon: '/images/translate/RPISEC.png' },
      { repo: 'Z0FCourse_ReverseEngineering-ja', title: 'Z0FCourse Reverse Engineering', icon: '/images/translate/0xZ0F.png' },
      { repo: 'linux-kernel-exploitation-ja', title: 'Linux Kernel Exploitation', icon: '/images/translate/xairy.png' },
      { repo: 'linux-exploitation-course-ja', title: 'Linux Exploitation Course', icon: '/images/translate/nnamon.png' },
      { repo: 'heap-exploitation-ja', title: 'Heap Exploitation', icon: '/images/translate/DhavalKapil.png' },
      { repo: 'cybersec-notes-ja', title: 'Cybersec Notes', icon: '/images/translate/ir0nstone.png' },
      { repo: 'ctf-wiki-ja', title: 'CTF Wiki', icon: '/images/translate/ctf-wiki.png' },
      { repo: 'BinExp-ja', title: 'BinExp', icon: '/images/translate/rosehgal.png' },
    ] },
  ] as { org: string; label: string; items: { repo: string; title: string; icon?: string }[] }[],
}

export const openSource = {
  title: { en: 'Open Source', ja: 'Open Source' },
  note: { en: 'Building tools for the community.', ja: 'コミュニティのための道具づくり。' },
}

export const contact = {
  title: { en: 'Contact', ja: 'Contact' },
  body: { en: 'Feel free to reach out by email, GitHub, or X. New tools and demos are posted on X, Instagram and Facebook.', ja: 'メール・GitHub・X から、お気軽にご連絡ください。新しい道具やデモは X・Instagram・Facebook に載せています。' },
}
