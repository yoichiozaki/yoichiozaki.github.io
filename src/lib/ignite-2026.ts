// Data behind the figures in content/blog/{ja,en}/microsoft-ignite-2026.mdx.
//
// Announcement statuses follow the wording of the Microsoft Ignite 2026 Book of News
// (https://news.microsoft.com/events/ignite/2026/book-of-news/). Where the product's own
// Ignite blog post is more specific (for example "limited preview" for an item the Book
// of News calls "preview"), the more specific status is used. Items whose status the
// two sources contradict (GA in one, preview in the other), and items with no stated
// availability, are left out. An item whose availability differs by surface (GA in
// GitHub but a private preview in Foundry) is split into separate entries.

export type Bilingual = { ja: string; en: string };

export type IgniteAreaId =
  | "azure-infra"
  | "azure-data"
  | "foundry"
  | "github"
  | "copilot"
  | "edge"
  | "iq"
  | "security"
  | "windows";

export type IgniteStatusId = "ga" | "preview" | "limited" | "upcoming";

export type IgniteArea = { id: IgniteAreaId } & Bilingual;

export type IgniteStatus = { id: IgniteStatusId; color: string } & Bilingual;

export type IgniteAnnouncement = {
  id: string;
  area: IgniteAreaId;
  status: IgniteStatusId;
  name: Bilingual;
  detail?: Bilingual;
};

export const IGNITE_AREAS: readonly IgniteArea[] = [
  { id: "azure-infra", ja: "Azure（基盤・運用）", en: "Azure (infrastructure and operations)" },
  { id: "azure-data", ja: "Azure（データ）", en: "Azure (data)" },
  { id: "foundry", ja: "Microsoft Foundry", en: "Microsoft Foundry" },
  { id: "github", ja: "GitHub", en: "GitHub" },
  { id: "copilot", ja: "Microsoft Copilot", en: "Microsoft Copilot" },
  { id: "edge", ja: "Microsoft Edge", en: "Microsoft Edge" },
  { id: "iq", ja: "Microsoft IQ", en: "Microsoft IQ" },
  { id: "security", ja: "セキュリティー", en: "Security" },
  { id: "windows", ja: "Windows", en: "Windows" },
];

export const IGNITE_STATUSES: readonly IgniteStatus[] = [
  { id: "ga", color: "#047857", ja: "GA（順次展開を含む）", en: "GA (including staged rollouts)" },
  { id: "preview", color: "#4338ca", ja: "パブリック プレビュー", en: "Public preview" },
  {
    id: "limited",
    color: "#b45309",
    ja: "限定提供（Frontier、プライベート プレビューなど）",
    en: "Limited (Frontier, private preview, etc.)",
  },
  { id: "upcoming", color: "#6b7280", ja: "提供予定（未提供）", en: "Scheduled (not yet available)" },
];

const a = (
  id: string,
  area: IgniteAreaId,
  status: IgniteStatusId,
  ja: string,
  en: string,
  detail?: Bilingual,
): IgniteAnnouncement => ({ id, area, status, name: { ja, en }, ...(detail ? { detail } : {}) });

export const IGNITE_ANNOUNCEMENTS: readonly IgniteAnnouncement[] = [
  // ── Azure: infrastructure, operations, modernization ──────────────────────
  a("chaos-workspaces", "azure-infra", "ga", "Azure Chaos Studio Workspaces", "Azure Chaos Studio Workspaces"),
  a("cc-cleanroom", "azure-infra", "limited", "Azure Confidential Clean Room", "Azure Confidential Clean Room"),
  a("cobalt200", "azure-infra", "ga", "Azure Cobalt 200 VM", "Azure Cobalt 200 VMs"),
  a("monitor-nl", "azure-infra", "ga", "自然言語によるワークロードの計画とデプロイ", "Natural-language planning and deployment of workloads"),
  a("azure-copilot-spaces", "azure-infra", "preview", "Azure Copilot のスペースとカスタム スキル", "Azure Copilot spaces and custom skills"),
  a("workload-center", "azure-infra", "limited", "Azure Workload Center（Oracle、SAP）", "Azure Workload Center for Oracle and SAP"),
  a("sre-agent", "azure-infra", "preview", "Azure SRE Agent のエンタープライズ向け機能", "Enterprise capabilities for Azure SRE Agent", {
    ja: "カスタマー マネージド キー、Entra Agent ID と Agent 365 の統合、エージェント間の連携、Teams 統合、マルチクラウド",
    en: "Customer-managed keys, Entra Agent ID and Agent 365 integration, cross-agent communication, Teams, multicloud",
  }),
  a("health-models", "azure-infra", "ga", "Azure Monitor の health models", "Azure Monitor health models"),
  a("foundry-aks", "azure-infra", "limited", "Foundry のモデルとエージェントを自社の AKS へデプロイ", "Deploy Foundry models and agents to your own AKS clusters"),
  a("agent-grid", "azure-infra", "preview", "Agent Grid", "Agent Grid"),
  a("agent-sandbox", "azure-infra", "preview", "AKS の Agent Sandbox 拡張", "Agent Sandbox extension for AKS"),
  a("flex-nodes", "azure-infra", "preview", "AKS の Flex nodes", "Flex nodes for AKS"),
  a("catalyst-agent-modernize", "azure-infra", "preview", "Azure Catalyst agent のモダナイズと実行の機能", "Modernization and execution capabilities in Azure Catalyst agent"),
  a("ghcp-modernization", "azure-infra", "ga", "GitHub Copilot のモダナイズ機能（ルールブック、BYOM）", "GitHub Copilot modernization: rulebooks and bring-your-own-model"),
  a("ghcp-modernization-scenarios", "azure-infra", "preview", "GitHub Copilot のモダナイズの新シナリオ（BizTalk から Logic Apps など）", "New GitHub Copilot modernization scenarios (such as BizTalk to Logic Apps)"),
  a("ws2028", "azure-infra", "preview", "Windows Server 2028（セキュリティー、性能、管理）", "Windows Server 2028 (security, performance, management)", {
    ja: "Windows Server Insider Program で提供",
    en: "Through the Windows Server Insider Program",
  }),
  a("ws2028-hybrid", "azure-infra", "limited", "Windows Server 2028 のハイブリッド インテリジェンス", "Windows Server 2028 hybrid intelligence", {
    ja: "早期アクセス プログラム",
    en: "Early access program",
  }),

  // ── Azure: data ────────────────────────────────────────────────────────────
  a("cosmos-shell", "azure-data", "ga", "Azure Cosmos DB Shell", "Azure Cosmos DB Shell"),
  a("cosmos-modeler", "azure-data", "preview", "Cosmos DB の VS Code 拡張の AI データ モデラー", "AI-assisted data modeler in the Cosmos DB extension for VS Code"),
  a("cosmos-rust", "azure-data", "ga", "Azure Cosmos DB の Rust SDK", "Rust SDK for Azure Cosmos DB"),
  a("cosmos-reranker", "azure-data", "ga", "Cosmos DB のセマンティック リランカー", "Semantic reranker in Cosmos DB"),
  a("cosmos-bm25", "azure-data", "ga", "Cosmos DB の全文検索の FuzzyBM25 スコア", "FuzzyBM25 score projection in Cosmos DB full-text search"),
  a("cosmos-backup", "azure-data", "ga", "Azure Backup for Azure Cosmos DB", "Azure Backup for Azure Cosmos DB"),
  a("docdb-vscode", "azure-data", "ga", "Azure DocumentDB の VS Code 拡張", "Azure DocumentDB extension for VS Code"),
  a("docdb-instant", "azure-data", "ga", "DocumentDB クラスターのほぼ即時のプロビジョニング（M10〜M30）", "Near-instant DocumentDB cluster provisioning (M10 to M30)"),
  a("docdb-arc", "azure-data", "preview", "Azure Arc 対応の DocumentDB", "DocumentDB enabled by Azure Arc"),
  a("docdb-local", "azure-data", "preview", "Azure Local 上の DocumentDB", "DocumentDB on Azure Local"),
  a("docdb-rbac", "azure-data", "preview", "DocumentDB のデータベース・コレクション単位の RBAC", "Fine-grained RBAC for DocumentDB databases and collections"),
  a("horizondb", "azure-data", "ga", "Azure HorizonDB", "Azure HorizonDB"),
  a("horizondb-models", "azure-data", "preview", "HorizonDB の AI モデル管理", "Built-in AI model management in HorizonDB"),
  a("horizondb-ai-functions", "azure-data", "preview", "HorizonDB の AI Functions と AI Pipelines", "AI Functions and AI Pipelines in HorizonDB"),
  a("pg-vscode", "azure-data", "ga", "PostgreSQL の VS Code 拡張", "PostgreSQL extension for VS Code"),
  a("horizondb-mirroring", "azure-data", "preview", "HorizonDB の Fabric へのミラーリング", "Mirroring HorizonDB into Fabric"),
  a("redis8", "azure-data", "preview", "Azure Managed Redis の Redis 8", "Redis 8 in Azure Managed Redis"),
  a("redis-agent-kit", "azure-data", "preview", "Azure Managed Redis agent kit", "Azure Managed Redis agent kit"),
  a("sqlmi-zr", "azure-data", "ga", "SQL Managed Instance（次世代 General Purpose）のゾーン冗長", "Zone redundancy for SQL Managed Instance Next-gen General Purpose"),
  a("sqlmi-memory", "azure-data", "ga", "ゾーン冗長の SQL Managed Instance の柔軟なメモリー", "Flexible memory for zone-redundant SQL Managed Instance"),
  a("sqlmi-link-ag", "azure-data", "ga", "Managed Instance link の複数データベースの可用性グループ対応", "Managed Instance link for multi-database availability groups"),
  a("sql-container", "azure-data", "preview", "Azure SQL Database のコンテナー（ローカル開発）", "Azure SQL Database container for local development"),
  a("database-hub", "azure-data", "ga", "Fabric の Database Hub", "Database Hub in Fabric"),
  a("database-agents", "azure-data", "preview", "SQL と PostgreSQL のデータベース エージェント", "SQL and PostgreSQL database agents"),
  a("fabric-horizondb", "azure-data", "preview", "Microsoft Fabric HorizonDB", "Microsoft Fabric HorizonDB"),
  a("dms-oracle-pg", "azure-data", "preview", "DMS による Oracle から PostgreSQL への移行", "DMS for Oracle-to-PostgreSQL migration"),
  a("dms-pg-horizondb", "azure-data", "preview", "DMS による Azure Database for PostgreSQL から HorizonDB への移行", "DMS from Azure Database for PostgreSQL to HorizonDB"),
  a("pg-burstable-v2", "azure-data", "preview", "PostgreSQL の Burstable v2 コンピューティング", "Burstable v2 compute for PostgreSQL"),
  a("pg-cobalt200", "azure-data", "ga", "Azure Database for PostgreSQL の Cobalt 200", "Cobalt 200 for Azure Database for PostgreSQL"),
  a("pg-amd-v6-cc", "azure-data", "ga", "PostgreSQL の AMD v6 コンフィデンシャル コンピューティング", "AMD v6 confidential compute for PostgreSQL"),
  a("pg-backup-v2", "azure-data", "preview", "PostgreSQL 向け Azure Backup のバージョン 2", "Azure Backup version 2 for PostgreSQL flexible server and elastic clusters"),
  a("pg-zr-ha", "azure-data", "ga", "同一ゾーンの HA からゾーン冗長の HA への変換", "Same-zone to zone-redundant HA conversion"),
  a("powerbi-data-apps", "azure-data", "preview", "Power BI のデータ アプリ作成（Pro）", "Custom data apps in Power BI (Pro)"),
  a("rayfin-fabric-apps", "azure-data", "ga", "Rayfin と Fabric apps", "Rayfin and Fabric apps"),

  // ── Microsoft Foundry and models ───────────────────────────────────────────
  a("multiturn-eval", "foundry", "ga", "マルチターン評価", "Multi-turn evaluation"),
  a("rubric-safety", "foundry", "preview", "ルーブリック評価の安全性への対応", "Safety support for rubric evaluators"),
  a("insights", "foundry", "ga", "本番シグナルの自動分析（insights）", "Production insights"),
  a("human-annotation", "foundry", "preview", "人手アノテーション", "Human annotation"),
  a("agent-optimizer", "foundry", "ga", "Agent optimizer", "Agent optimizer"),
  a("programmed-training", "foundry", "preview", "Programmed Training", "Programmed Training"),
  a("decision-11", "foundry", "ga", "Microsoft-Decision-1.1", "Microsoft-Decision-1.1"),
  a("mai-code2-github", "foundry", "ga", "MAI-Code-2 と MAI-Code-2-Flash（GitHub）", "MAI-Code-2 and MAI-Code-2-Flash in GitHub"),
  a("mai-code2flash-foundry", "foundry", "limited", "MAI-Code-2-Flash（Foundry）", "MAI-Code-2-Flash in Foundry"),
  a("mai-image27", "foundry", "preview", "MAI-Image-2.7 と MAI-Image-2.7-Flash", "MAI-Image-2.7 and MAI-Image-2.7-Flash"),
  a("fal-video", "foundry", "preview", "fal の動画生成モデル（Kling、LTX、MiniMax）", "fal video generation models (Kling, LTX, MiniMax)"),
  a("baseten", "foundry", "preview", "Baseten on Foundry", "Baseten on Foundry"),

  // ── GitHub ─────────────────────────────────────────────────────────────────
  a("copilot-sdk-2", "github", "ga", "Microsoft Copilot SDK 2.0", "Microsoft Copilot SDK 2.0"),

  // ── Microsoft Copilot and business applications ───────────────────────────
  a("a365-cost-mgmt", "copilot", "preview", "Agent 365 Cost Management（支出の内訳、ポリシー、上限、アラート）", "Agent 365 Cost Management (spend drivers, policies, limits, alerts)"),
  a("a365-cost-forecast", "copilot", "limited", "Agent 365 Cost Management の予測と最適化の推奨", "Forecasting and optimization recommendations in Agent 365 Cost Management"),
  a("a365-value-insights", "copilot", "upcoming", "他社製エージェントを含む価値の分析と、事業部門への権限委任", "Value insights across non-Microsoft agents and delegation to business leaders", {
    ja: "12 月",
    en: "December",
  }),
  a("a365-business-analytics", "copilot", "limited", "Agent 365 Business Analytics", "Agent 365 Business Analytics"),
  a("autopilot", "copilot", "limited", "Autopilot", "Autopilot"),
  a("cmr", "copilot", "ga", "Copilot Managed Runtime", "Copilot Managed Runtime"),
  a("workspaces", "copilot", "limited", "Copilot Workspaces", "Copilot Workspaces"),
  a("d365-sales-plugin", "copilot", "ga", "Dynamics 365 Sales プラグイン", "Dynamics 365 Sales plugin"),
  a("d365-erp-plugin", "copilot", "ga", "Dynamics 365 ERP アプリ プラグイン", "Dynamics 365 ERP apps plugin"),
  a("copilot-code", "copilot", "limited", "Copilot Code（ローカル サンドボックスを含む）", "Copilot Code (including the local sandbox)", {
    ja: "12 月に GA の予定",
    en: "GA planned for December",
  }),
  a("home", "copilot", "ga", "Home（Chat と Cowork の入口の統合）", "Home (a single starting point for Chat and Cowork)", {
    ja: "全世界で順次展開",
    en: "Rolling out worldwide",
  }),
  a("auto-recommend", "copilot", "ga", "Auto による Chat から Cowork への切り替えの提案", "Auto recommending Cowork for complex tasks"),
  a("auto-decision", "copilot", "limited", "Cowork の Auto での Decision-1.1 による推論量の調整", "Auto in Cowork choosing effort with Microsoft-Decision-1.1"),
  a("cowork-declarative", "copilot", "limited", "Cowork のタスク提案と宣言型エージェントの呼び出し", "Cowork task suggestions and declarative agents"),
  a("office-in-copilot", "copilot", "ga", "Office in Copilot（Word、Excel、PowerPoint）", "Office in Copilot (Word, Excel, PowerPoint)"),
  a("d365-activate-erp", "copilot", "limited", "Dynamics 365 Activate の ERP 移行（SAP ECC から）", "Dynamics 365 Activate for ERP migration from SAP ECC", {
    ja: "SAP ECC の分析はプライベート プレビュー",
    en: "SAP ECC discovery is in private preview",
  }),
  a("d365-activate-sf", "copilot", "ga", "Dynamics 365 Activate の Salesforce からの移行", "Dynamics 365 Activate migration from Salesforce"),
  a("salesforce-in-copilot", "copilot", "preview", "Salesforce in Copilot（Copilotforce）", "Salesforce in Copilot (Copilotforce)"),
  a("sales-cloud-teams", "copilot", "limited", "Teams の Sales Cloud", "Sales Cloud in Teams"),
  a("sf-data360-fabric", "copilot", "ga", "Salesforce Data 360 と Fabric のゼロコピー連携", "Zero Copy data federation between Salesforce Data 360 and Fabric"),
  a("today", "copilot", "limited", "Today（Brief と Feed）", "Today (Brief and Feed)"),

  // ── Microsoft Edge ─────────────────────────────────────────────────────────
  a("skills-recorder", "edge", "upcoming", "Cowork 用のスキル レコーダー", "Skills recorder for Copilot Cowork", {
    ja: "年内にプレビュー",
    en: "Preview by the end of the year",
  }),
  a("managed-agent-browsing", "edge", "preview", "エージェント用の管理されたブラウジング", "Managed agent browsing"),
  a("extension-safety", "edge", "ga", "拡張機能の安全性評価", "Extension safety"),
  a("extension-leak-control", "edge", "preview", "拡張機能による情報漏えいの制御", "Extension leak control"),
  a("edge-sentinel", "edge", "preview", "Edge for Business の Microsoft Sentinel コネクター", "Microsoft Sentinel connector for Edge for Business"),
  a("edge-gsa", "edge", "preview", "Edge for Business での Entra Global Secure Access", "Entra Global Secure Access in Edge for Business"),

  // ── Microsoft IQ ───────────────────────────────────────────────────────────
  a("microsoft-iq", "iq", "ga", "Microsoft IQ", "Microsoft IQ"),
  a("context-mgmt", "iq", "ga", "エンタープライズ コンテキスト管理（Copilot、GitHub Copilot、Foundry、MCP）", "Enterprise context management across Copilot, GitHub Copilot, Foundry and MCP"),
  a("building-blocks", "iq", "ga", "プラグイン、スキル、ツール、エージェントの再利用", "Reusable plugins, skills, tools and agents"),
  a("business-plugins", "iq", "limited", "Microsoft IQ の business plugins", "Business plugins in Microsoft IQ"),
  a("foundry-iq-graphs", "iq", "preview", "Foundry IQ のナレッジ グラフ", "Knowledge graphs in Foundry IQ"),
  a("retriever-1", "iq", "preview", "Microsoft-Retriever-1", "Microsoft-Retriever-1"),
  a("foundry-iq-default", "iq", "upcoming", "新しい Foundry プロジェクトへの Foundry IQ リソースの標準搭載", "A Foundry IQ resource in every new Foundry project", {
    ja: "12 月にパブリック プレビュー",
    en: "Public preview in December",
  }),
  a("sharepoint-source", "iq", "ga", "SharePoint のインデックス済みナレッジ ソース", "SharePoint indexed knowledge source"),
  a("fabric-iq-copilot", "iq", "ga", "Microsoft Copilot での Power BI セマンティック モデル", "Power BI semantic models in Microsoft Copilot"),
  a("fabric-iq-excel", "iq", "preview", "Excel での Fabric IQ", "Fabric IQ in Excel"),
  a("fabric-iq-ghcp", "iq", "preview", "GitHub Copilot での Fabric IQ オントロジー", "Fabric IQ ontologies in GitHub Copilot"),
  a("fabric-iq-chatgpt-claude", "iq", "preview", "ChatGPT と Claude 向けの Fabric IQ コネクター", "Fabric IQ connectors for ChatGPT and Claude"),
  a("web-iq", "iq", "ga", "Web IQ（すべての Azure 顧客へ、値下げ）", "Web IQ for all Azure customers, at a lower price"),
  a("web-iq-auto", "iq", "ga", "Web IQ の Auto モード", "Auto mode in Web IQ"),
  a("web-iq-auto-advanced", "iq", "ga", "Web IQ Auto Advanced", "Web IQ Auto Advanced"),
  a("web-iq-scopes", "iq", "ga", "Web IQ Scopes", "Web IQ Scopes"),
  a("web-iq-places", "iq", "ga", "Web IQ Places", "Web IQ Places"),
  a("web-iq-weather", "iq", "ga", "Web IQ Weather", "Web IQ Weather"),
  a("web-iq-commerce", "iq", "limited", "Web IQ Commerce", "Web IQ Commerce"),
  a("web-iq-health", "iq", "ga", "Web IQ の医療情報向けランキング", "Health-aware ranking in Web IQ"),
  a("work-iq-context", "iq", "ga", "Work IQ の新しい検索機能", "New retrieval capabilities in Work IQ"),
  a("work-iq-actions", "iq", "ga", "Work IQ の長時間のタスク", "Long-running tasks in Work IQ"),
  a("work-iq-listen", "iq", "preview", "Work IQ の listen 機能", "Work IQ listen capability"),
  a("work-iq-controls", "iq", "preview", "Work IQ の統制機能の拡充", "Expanded enterprise controls in Work IQ"),
  a("work-iq-partners", "iq", "ga", "OpenAI の ChatGPT で使う Work IQ", "Work IQ in OpenAI's ChatGPT", {
    ja: "Anthropic 向けは近日提供",
    en: "Anthropic coming soon",
  }),

  // ── Security and identity ─────────────────────────────────────────────────
  a("dynamic-agent-risk", "security", "preview", "Dynamic Agent Risk", "Dynamic Agent Risk"),
  a("a365-insights-default", "security", "ga", "Microsoft のエージェントの利用状況の分析（Agent 365 のライセンス不要）", "Usage insights for Microsoft agents without an Agent 365 license"),
  a("a365-action-center", "security", "upcoming", "Agent 365 の Action Center", "Agent 365 action center", {
    ja: "12 月にプライベート プレビュー",
    en: "Private preview in December",
  }),
  a("agent-map-classification", "security", "preview", "Agent Map の用途とタスクの分類", "Business use-case and task classification in Agent Map"),
  a("plugin-skill-governance", "security", "ga", "Copilot と Cowork のプラグインとスキルの管理", "Plugins and skills governance for Copilot and Cowork"),
  a("mcp-governance", "security", "preview", "MCP サーバーとツールの管理（Azure AI Gateway、LiteLLM）", "Governance for MCP servers and tools (Azure AI Gateway, LiteLLM)"),
  a("shadow-agent-governance", "security", "preview", "ローカル エージェントとシャドー エージェントの管理", "Local and shadow agent governance"),
  a("mdash", "security", "limited", "Codename MDASH", "Codename MDASH", {
    ja: "対象組織向けのプレビュー",
    en: "Preview for eligible organizations",
  }),
  a("isoc-core", "security", "ga", "Integrated Security Operations Center の中核機能", "Integrated Security Operations Center core capabilities"),
  a("isoc-siem", "security", "preview", "ISOC の SIEM の全機能と Defender データの 90 日保持", "Full SIEM breadth and 90-day Defender data retention in ISOC"),
  a("vuln-shielding", "security", "preview", "脆弱性シールド", "Vulnerability shielding"),
  a("defender-agent-native", "security", "ga", "ローカル エージェントのランタイム保護（エージェント統合型）", "Agent-native runtime protection for local agents", {
    ja: "Claude Code、GitHub Copilot CLI、GitHub Copilot app など",
    en: "Claude Code, GitHub Copilot CLI, GitHub Copilot app and others",
  }),
  a("defender-network", "security", "ga", "ローカル エージェントのランタイム保護（ネットワーク型）", "Network-based runtime protection for local agents", {
    ja: "OpenClaw、Ollama Desktop、ChatGPT など",
    en: "OpenClaw, Ollama Desktop, ChatGPT and others",
  }),
  a("zero-day-ti", "security", "preview", "ゼロデイと新興脅威のインテリジェンス", "Zero-day and emerging threats experience"),
  a("agent-id-local", "security", "preview", "検出したローカル エージェントへの Agent ID の付与", "Agent ID for discovered local agents"),
  a("agent-id-cloud", "security", "preview", "Microsoft のクラウド エージェント（Autopilot）への Agent ID", "Agent ID for Microsoft cloud agents (Autopilot)"),
  a("mcp-server-enterprise", "security", "ga", "Microsoft MCP Server for Enterprise", "Microsoft MCP Server for Enterprise"),
  a("ca-policy-plans", "security", "preview", "条件付きアクセスのポリシー プラン", "Conditional Access policy plans"),
  a("high-assurance-creds", "security", "preview", "高保証の資格情報", "High assurance credentials"),
  a("entra-backup", "security", "preview", "Entra Backup and Recovery Premium", "Entra Backup and Recovery Premium"),
  a("cross-tenant-config", "security", "preview", "テナントをまたぐ構成管理", "Cross-tenant configuration management"),
  a("pim", "security", "preview", "Privileged Identity Management の強化", "Privileged Identity Management enhancements"),
  a("dynamic-groups", "security", "preview", "動的メンバーシップ グループの拡張", "Dynamic membership group enhancements"),
  a("gsa-local-agents", "security", "preview", "ローカル エージェントのネットワークの可視化と制御", "Network visibility and control for local agents"),
  a("mcp-firewall", "security", "preview", "MCP Firewall", "MCP Firewall"),
  a("unsanctioned-agents", "security", "preview", "未承認エージェントへの統合ポリシー", "Policies for unsanctioned agents"),
  a("adaptive-access", "security", "preview", "アダプティブ アクセス", "Adaptive access"),
  a("external-id", "security", "preview", "External ID の顧客向け認証体験", "Improved customer identity experiences in External ID"),
  a("ai-readiness", "security", "upcoming", "Perception の AI Readiness Initiatives", "AI Readiness Initiatives in Perception", {
    ja: "1 月にプレビュー",
    en: "Preview in January",
  }),
  a("intune-local-agents", "security", "preview", "Intune によるローカル AI エージェントの管理", "Intune governance for local AI agents"),
  a("perception", "security", "ga", "Microsoft Perception", "Microsoft Perception"),
  a("webapp-pentest", "security", "limited", "Web アプリの侵入テスト エージェント", "Web App Pen Test Agent", {
    ja: "招待制のプレビュー",
    en: "Invite-only preview",
  }),
  a("reduce-exposure", "security", "preview", "Reduce exposure risk プレイブック", "Reduce exposure risk playbook"),
  a("secure-agents-playbooks", "security", "limited", "AI エージェントを守るプレイブック", "Secure AI agents playbooks"),
  a("purview-copilot-dlp", "security", "upcoming", "Copilot 向けの DLP の強化", "Stronger DLP for Copilot", {
    ja: "2027 年 1 月にプレビュー",
    en: "Preview in January 2027",
  }),
  a("purview-endpoint-agents", "security", "upcoming", "Windows 上の AI エージェントのデータ保護", "Data security for endpoint AI agents on Windows", {
    ja: "2027 年 1 月にプレビュー",
    en: "Preview in January 2027",
  }),

  // ── Windows and Windows 365 ───────────────────────────────────────────────
  a("copilot-files", "windows", "preview", "Copilot on Windows のファイル管理", "Local file management in Copilot on Windows"),
  a("copilot-diagnostics", "windows", "preview", "Copilot on Windows の PC 診断", "Local PC diagnostics in Copilot on Windows"),
  a("copilot-search", "windows", "preview", "新しい Windows Search からの Copilot", "Copilot in the new Windows Search"),
  a("direct-stream", "windows", "ga", "Direct Stream の改善", "Direct Stream enhancements"),
  a("direct-stream-gpu", "windows", "upcoming", "GPU 搭載 Cloud PC の 4K・60 fps ストリーム（NVIDIA と協力）", "4K 60 fps streams on GPU Cloud PCs (with NVIDIA)", {
    ja: "来年初めにプレビュー",
    en: "Preview early next year",
  }),
  a("w365-admin-assistant", "windows", "preview", "Windows 365 admin assistant", "Windows 365 admin assistant"),
  a("windows-mam", "windows", "preview", "Windows App 向けの Windows MAM", "Windows MAM for the Windows App"),
  a("context-redirections", "windows", "ga", "接続の信頼度に応じたリダイレクトの制御", "Context-based redirections"),
  a("endpoint-security-platform", "windows", "ga", "Windows Endpoint Security Platform", "Windows Endpoint Security Platform"),
  a("eam-all-apps", "windows", "limited", "すべての Windows アプリの自動更新", "Automatic updates for all Windows apps"),
  a("declarative-dm", "windows", "preview", "宣言型デバイス管理", "Declarative device management"),
  a("experience-controls", "windows", "limited", "Experience controls", "Experience controls"),
  a("os-reliability", "windows", "limited", "Autopatch の OS 信頼性レポート", "OS reliability reporting in Autopatch"),
  a("w365-agents-credits", "windows", "ga", "Windows 365 for Agents の Copilot Credits 対応", "Copilot Credits for Windows 365 for Agents"),
  a("w365-agents-studio", "windows", "ga", "Copilot Studio の Standard harness での Windows 365 for Agents", "Windows 365 for Agents in the Copilot Studio Standard harness"),
  a("w365-agents-copilot-harness", "windows", "upcoming", "Microsoft Copilot harness での Windows 365 for Agents", "Windows 365 for Agents in the Microsoft Copilot harness", {
    ja: "12 月にプレビュー",
    en: "Preview in December",
  }),
  a("w365-agents-foundry-mcp", "windows", "upcoming", "Foundry 向けの Windows 365 for Agents MCP", "Windows 365 for Agents MCP for Foundry", {
    ja: "来年初めにプレビュー",
    en: "Preview early next year",
  }),
  a("w365-agents-onprem", "windows", "preview", "エージェント ID によるオンプレミスのアプリへのアクセス", "On-premises app access with agent identities"),
  a("w365-agents-persistent", "windows", "limited", "常時稼働の Cloud PC", "Persistent Cloud PCs", {
    ja: "Frontier でプレビュー",
    en: "Preview in Frontier",
  }),
  a("w365-local-ai", "windows", "ga", "Windows 365 Cloud PC でのローカル AI モデル（最大 32 vCPU、GPU）", "Local AI models on Windows 365 Cloud PCs (up to 32 vCPU, GPU)"),
  a("ws2025-avd-hybrid", "windows", "limited", "Windows Server 2025 と AVD Hybrid", "Windows Server 2025 with AVD Hybrid"),
  a("process-containers", "windows", "preview", "プロセス コンテナー", "Process container capabilities"),
  a("permissive-mode", "windows", "ga", "学習モードと許容モード", "Learning and permissive mode"),
];

/**
 * Book of News items left out of IGNITE_ANNOUNCEMENTS because the Book of News and a
 * product's own Ignite post (or two passages of the Book of News) give different statuses.
 */
export const IGNITE_EXCLUDED: readonly { id: string; name: string; conflict: string }[] = [
  { id: "chaos-aks", name: "Azure Chaos Studio extension for AKS", conflict: "Book of News GA; Chaos Studio Tech Community post public preview" },
  { id: "cc-vr72", name: "VR72 multi-GPU confidential computing", conflict: "Book of News preview; confidential computing post 'planned for a future release'" },
  { id: "cc-enclaves", name: "Azure Confidential Enclaves and AKS Kata CoCo", conflict: "Book of News preview; confidential computing post 'planned for a future release'" },
  { id: "catalyst", name: "Azure Catalyst", conflict: "Book of News GA; Catalyst post 'public preview unless noted as GA'" },
  { id: "catalyst-agent", name: "Azure Catalyst agent", conflict: "Book of News GA; Catalyst post 'public preview unless noted as GA'" },
  { id: "pg-pitr-immutable", name: "Point-in-time restore immutability for PostgreSQL", conflict: "Book of News GA; PostgreSQL post preview" },
  { id: "fabric-iq-apps", name: "Fabric IQ in Fabric apps", conflict: "Book of News GA; Microsoft IQ post 'now in preview'" },
  { id: "mai-cyber2flash", name: "MAI-Cyber-2-Flash in Codename MDASH", conflict: "Book of News model section 'available in preview only in Codename MDASH'; its MDASH section 'will use MAI-Cyber-2 once evaluation testing is complete'; MAI post 'starting mid-December'" },
  { id: "managed-training", name: "Managed Training in Foundry", conflict: "Book of News Foundry section preview; Microsoft IQ section and blog list only Programmed Training as preview" },
  { id: "gsa-agentic-traffic", name: "Agentic traffic acquisition in Global Secure Access", conflict: "Book of News GA; Entra post preview" },
  { id: "baseline-protection", name: "Windows baseline protection", conflict: "Book of News private preview; Windows blog preview in the Windows Insider Program" },
  { id: "intune-ws2028", name: "Intune and Autopatch for Windows Server 2028", conflict: "Book of News private preview in one passage, no status in the other; Windows blog presents it as available" },
  { id: "purview-classification", name: "Purview classification and labeling", conflict: "Book of News preview; Purview post GA in January 2027" },
];

export type StatusCounts = Record<IgniteStatusId, number>;

const emptyCounts = (): StatusCounts => ({ ga: 0, preview: 0, limited: 0, upcoming: 0 });

export function countByStatus(items: readonly IgniteAnnouncement[] = IGNITE_ANNOUNCEMENTS): StatusCounts {
  const counts = emptyCounts();
  for (const item of items) counts[item.status] += 1;
  return counts;
}

export function countByAreaAndStatus(
  items: readonly IgniteAnnouncement[] = IGNITE_ANNOUNCEMENTS,
): Record<IgniteAreaId, StatusCounts> {
  const result = Object.fromEntries(IGNITE_AREAS.map((area) => [area.id, emptyCounts()])) as Record<
    IgniteAreaId,
    StatusCounts
  >;
  for (const item of items) result[item.area][item.status] += 1;
  return result;
}

// ── Microsoft Patch Tuesday CVE counts, 2026 ────────────────────────────────

export type PatchTuesdayMonth = { month: number; cves: number; source: string };

export const PATCH_TUESDAY_2026: readonly PatchTuesdayMonth[] = [
  { month: 3, cves: 83, source: "https://cyberscoop.com/microsoft-patch-tuesday-march-2026/" },
  { month: 4, cves: 165, source: "https://cyberscoop.com/microsoft-patch-tuesday-april-2026/" },
  { month: 5, cves: 137, source: "https://cyberscoop.com/microsoft-patch-tuesday-may-2026/" },
  { month: 6, cves: 206, source: "https://cyberscoop.com/microsoft-patch-tuesday-june-2026/" },
  { month: 7, cves: 622, source: "https://cyberscoop.com/microsoft-patch-tuesday-july-2026/" },
  {
    month: 8,
    cves: 421,
    source: "https://www.securityweek.com/august-2026-patch-tuesday-microsoft-fixes-421-cves-one-exploited-zero-day/",
  },
  { month: 9, cves: 974, source: "https://cyberscoop.com/microsoft-patch-tuesday-september-2026/" },
  { month: 10, cves: 1413, source: "https://cyberscoop.com/microsoft-patch-tuesday-october-2026/" },
  { month: 11, cves: 1094, source: "https://cyberscoop.com/microsoft-patch-tuesday-november-2026/" },
];

/**
 * The previous full-year record for Microsoft CVEs (2020), per Tenable as quoted by CyberScoop in July.
 * CyberScoop's October article counts the same year as 1,261; the article text gives both.
 */
export const PREVIOUS_ANNUAL_CVE_RECORD = 1245;
export const PREVIOUS_ANNUAL_CVE_RECORD_ALT = 1261;

// ── Price-performance claims made by Microsoft AI at Ignite 2026 ───────────

export type ModelCostClaim = {
  id: string;
  model: string;
  /** Japanese label when the English model label is not a proper name. */
  modelJa?: string;
  baseline: string;
  /** Price of the Microsoft model as a fraction of the baseline's price (or cost per task). */
  relativeCost: number;
  /** True when the source states an upper bound ("less than 2%"). */
  upperBound?: boolean;
  /** True when the source computes the ratio at a 50% promotional price; the list price is twice as high. */
  promotional?: boolean;
  quality: Bilingual;
  kind: "mai" | "decision" | "custom";
};

export const MODEL_COST_CLAIMS: readonly ModelCostClaim[] = [
  {
    id: "code2-sol",
    model: "MAI Code 2",
    baseline: "GPT-6.1 Sol",
    relativeCost: 0.4,
    promotional: true,
    quality: { ja: "性能の 98%", en: "98% of the performance" },
    kind: "mai",
  },
  {
    id: "code2-opus",
    model: "MAI Code 2",
    baseline: "Claude Opus 5.5",
    relativeCost: 0.05,
    promotional: true,
    quality: { ja: "性能の 96%", en: "96% of the performance" },
    kind: "mai",
  },
  {
    id: "code2flash-luna",
    model: "MAI Code 2 Flash",
    baseline: "GPT-6 Luna",
    relativeCost: 0.65,
    promotional: true,
    quality: { ja: "同等", en: "comparable" },
    kind: "mai",
  },
  {
    id: "code2flash-haiku",
    model: "MAI Code 2 Flash",
    baseline: "Claude Haiku 5.5",
    relativeCost: 0.2,
    promotional: true,
    quality: { ja: "同等", en: "comparable" },
    kind: "mai",
  },
  {
    id: "image27",
    model: "MAI Image 2.7",
    baseline: "GPT Image 2.6 Sunburst (max)",
    relativeCost: 0.2,
    quality: { ja: "上回る（画像編集）", en: "higher (image editing)" },
    kind: "mai",
  },
  {
    id: "cyber2flash",
    model: "MAI Cyber 2 Flash",
    baseline: "GPT-6 Astra",
    relativeCost: 0.02,
    upperBound: true,
    quality: { ja: "上回る（CyberGym-E2E）", en: "higher (CyberGym-E2E)" },
    kind: "mai",
  },
  {
    id: "att-custom",
    model: "AT&T custom MAI model",
    modelJa: "AT&T のカスタム MAI モデル",
    baseline: "GPT-6.1 Sol",
    relativeCost: 1 / 50,
    quality: { ja: "上回る（5G 分析の標準タスク）", en: "higher (standard 5G analytics tasks)" },
    kind: "custom",
  },
  {
    id: "decision11",
    model: "Decision 1.1",
    baseline: "GPT-6.1 Sol",
    relativeCost: 1 / 79,
    quality: { ja: "判断タスク（50 倍高速）", en: "decision tasks (50x faster)" },
    kind: "decision",
  },
];

// ── GigaOm TCO study commissioned by Microsoft (October 2026 list prices) ──

export type TcoProduct = "copilot" | "chatgpt" | "claude";

export const COPILOT_TCO: Record<"everyday" | "advanced", Record<TcoProduct, number>> = {
  everyday: { copilot: 30, chatgpt: 81, claude: 205 },
  advanced: { copilot: 96, chatgpt: 149, claude: 299 },
};

// ── Capital spending and cash flow, July-September quarter (FY26 Q1 and FY27 Q1 earnings calls) ──

export type CashFlowMetric = "operatingCashFlow" | "cashPaidForPPE" | "freeCashFlow" | "capex" | "financeLeases";

/** Billions of US dollars. Free cash flow is operating cash flow minus cash paid for property and equipment. */
export type CashFlowQuarter = { id: "fy26q1" | "fy27q1"; label: Bilingual; source: string } & Record<CashFlowMetric, number>;

export const CASH_FLOW_QUARTERS: readonly [CashFlowQuarter, CashFlowQuarter] = [
  {
    id: "fy26q1",
    label: { ja: "2025 年 7〜9 月期（FY26 Q1）", en: "Jul-Sep 2025 (FY26 Q1)" },
    operatingCashFlow: 45.1,
    cashPaidForPPE: 19.4,
    freeCashFlow: 25.7,
    capex: 34.9,
    financeLeases: 11.1,
    source: "https://www.microsoft.com/en-us/investor/events/fy-2026/earnings-fy-2026-q1",
  },
  {
    id: "fy27q1",
    label: { ja: "2026 年 7〜9 月期（FY27 Q1）", en: "Jul-Sep 2026 (FY27 Q1)" },
    operatingCashFlow: 58.0,
    cashPaidForPPE: 39.4,
    freeCashFlow: 18.6,
    capex: 45.2,
    financeLeases: 7.4,
    source: "https://www.microsoft.com/en-us/investor/events/fy-2027/earnings-fy-2027-q1",
  },
];

// ── Opening keynote chapters (YouTube chapter list of "Microsoft Ignite: Opening Keynote 2026") ──

export type KeynoteTheme = "frame" | "copilot" | "intelligence" | "trust" | "infra";

export type KeynoteChapter = { start: number; title: string; speaker: string; theme: KeynoteTheme };

/** Length of the keynote video in seconds (2:25:50). */
export const KEYNOTE_LENGTH_SECONDS = 8750;

const t = (h: number, m: number, s: number) => h * 3600 + m * 60 + s;

export const KEYNOTE_CHAPTERS: readonly KeynoteChapter[] = [
  { start: t(0, 0, 0), title: "Opening video", speaker: "", theme: "frame" },
  { start: t(0, 1, 18), title: "Opening keynote", speaker: "Satya Nadella", theme: "frame" },
  { start: t(0, 7, 0), title: "Copilot: The new operating system for work", speaker: "Satya Nadella", theme: "copilot" },
  { start: t(0, 11, 20), title: "Introducing Copilot Workspaces", speaker: "Satya Nadella", theme: "copilot" },
  { start: t(0, 13, 34), title: "Microsoft IQ, Foundry & new MAI models", speaker: "Satya Nadella", theme: "intelligence" },
  { start: t(0, 22, 24), title: "Agent 365, Microsoft Perception & AI transparency", speaker: "Satya Nadella", theme: "trust" },
  { start: t(0, 29, 5), title: "Azure infrastructure, HorizonDB & custom silicon", speaker: "Satya Nadella", theme: "infra" },
  { start: t(0, 37, 42), title: "Demo: Copilot Today, Cowork & Autopilot", speaker: "Judson Althoff", theme: "copilot" },
  { start: t(0, 47, 4), title: "The new Copilot: Home, Office & Code", speaker: "Jacob Andreou", theme: "copilot" },
  { start: t(0, 49, 26), title: "Demo: Copilot Cowork & cost controls (Chevron)", speaker: "Chevron", theme: "copilot" },
  { start: t(0, 57, 20), title: "Copilot Today, Autopilot & Workspaces", speaker: "Jacob Andreou", theme: "copilot" },
  { start: t(0, 59, 27), title: "Demo: Dynamics 365 Sales plugin in Copilot (BlackRock)", speaker: "BlackRock", theme: "copilot" },
  { start: t(1, 7, 0), title: "Introducing Copilotforce (Accenture)", speaker: "Salesforce, Accenture", theme: "copilot" },
  { start: t(1, 13, 25), title: "Demo: Claims agent on Microsoft IQ (Unilever)", speaker: "Unilever", theme: "intelligence" },
  { start: t(1, 17, 49), title: "Introducing Microsoft IQ", speaker: "Arun Ulag", theme: "intelligence" },
  { start: t(1, 24, 35), title: "Demo: Optimizing agents in Foundry (Alaska Airlines)", speaker: "Jay Parikh", theme: "intelligence" },
  { start: t(1, 34, 57), title: "MAI models: Coding, cyber, image & more", speaker: "Mustafa Suleyman", theme: "intelligence" },
  { start: t(1, 41, 24), title: "Leading an AI transformation (Publicis Groupe)", speaker: "Publicis Groupe", theme: "intelligence" },
  { start: t(1, 47, 24), title: "Demo: Agent 365 for IT admins (AT&T)", speaker: "Charles Lamanna", theme: "trust" },
  { start: t(1, 55, 9), title: "Demo: Agent 365 Business Analytics", speaker: "Charles Lamanna", theme: "trust" },
  { start: t(2, 1, 1), title: "Security for the agentic era", speaker: "Aleš Holeček", theme: "trust" },
  { start: t(2, 7, 30), title: "Demo: Microsoft Perception", speaker: "David Weston", theme: "trust" },
  { start: t(2, 16, 34), title: "Governing & securing AI agents (BNY)", speaker: "BNY", theme: "trust" },
  { start: t(2, 21, 9), title: "Closing remarks", speaker: "Judson Althoff", theme: "frame" },
];

export const KEYNOTE_THEMES: readonly ({ id: KeynoteTheme; color: string } & Bilingual)[] = [
  { id: "copilot", color: "#2563eb", ja: "人の意欲（Copilot）", en: "Human ambition (Copilot)" },
  { id: "intelligence", color: "#7c3aed", ja: "知能（IQ、Foundry、MAI）", en: "Intelligence (IQ, Foundry, MAI)" },
  { id: "trust", color: "#047857", ja: "信頼（Agent 365、セキュリティー）", en: "Trust (Agent 365, security)" },
  { id: "infra", color: "#b45309", ja: "基盤（Azure）", en: "Infrastructure (Azure)" },
  { id: "frame", color: "#6b7280", ja: "導入と締めくくり", en: "Opening and closing" },
];

/** Seconds spent on each theme, from the chapter boundaries. */
export function keynoteSecondsByTheme(): Record<KeynoteTheme, number> {
  const totals: Record<KeynoteTheme, number> = { frame: 0, copilot: 0, intelligence: 0, trust: 0, infra: 0 };
  KEYNOTE_CHAPTERS.forEach((chapter, index) => {
    const end = KEYNOTE_CHAPTERS[index + 1]?.start ?? KEYNOTE_LENGTH_SECONDS;
    totals[chapter.theme] += end - chapter.start;
  });
  return totals;
}

// ── The announcements arranged as a stack ─────────────────────────────────

export type StackItem = { label: Bilingual; status?: IgniteStatusId };

export type StackLayer = { id: string; items: readonly StackItem[] } & Bilingual;

const s = (ja: string, en: string, status?: IgniteStatusId): StackItem => ({
  label: { ja, en },
  ...(status ? { status } : {}),
});

export const IGNITE_STACK: readonly StackLayer[] = [
  {
    id: "surface",
    ja: "仕事の入口",
    en: "Where work starts",
    items: [
      s("Home と Office in Copilot", "Home and Office in Copilot", "ga"),
      s("Copilot Code（12 月に GA の予定）", "Copilot Code (GA planned for December)", "limited"),
      s("Autopilot・Workspaces・Today", "Autopilot, Workspaces, Today", "limited"),
      s("Dynamics 365 プラグイン", "Dynamics 365 plugins", "ga"),
      s("Copilotforce（Salesforce）", "Copilotforce (Salesforce)", "preview"),
      s("Edge のエージェント用ブラウジング", "Managed agent browsing in Edge", "preview"),
    ],
  },
  {
    id: "context",
    ja: "文脈",
    en: "Context",
    items: [
      s("Microsoft IQ", "Microsoft IQ", "ga"),
      s("Work IQ・Fabric IQ・Foundry IQ・Web IQ", "Work IQ, Fabric IQ, Foundry IQ, Web IQ"),
      s("business plugins", "Business plugins", "limited"),
      s("350 超のコネクター", "350+ connectors"),
      s("ChatGPT・Claude 向けの Fabric IQ", "Fabric IQ for ChatGPT and Claude", "preview"),
    ],
  },
  {
    id: "models",
    ja: "モデル",
    en: "Models",
    items: [
      s("Foundry の 1 万 1,000 超のモデル", "11,000+ models in Foundry"),
      s("GPT-6.2・Claude 5.2 系・Meta", "GPT-6.2, Claude 5.2 family, Meta"),
      s("MAI Code 2（GitHub）", "MAI Code 2 (GitHub)", "ga"),
      s("Microsoft-Decision-1.1", "Microsoft-Decision-1.1", "ga"),
      s("MAI Image 2.7", "MAI Image 2.7", "preview"),
      s("MAI Licensed Weights（近日）", "MAI Licensed Weights (coming soon)"),
    ],
  },
  {
    id: "runtime",
    ja: "実行と改善",
    en: "Run and improve",
    items: [
      s("Copilot SDK 2.0", "Copilot SDK 2.0", "ga"),
      s("Copilot Managed Runtime", "Copilot Managed Runtime", "ga"),
      s("Agent optimizer", "Agent optimizer", "ga"),
      s("Programmed Training", "Programmed Training", "preview"),
      s("常時稼働の Cloud PC（Windows 365 for Agents）", "Persistent Cloud PCs (Windows 365 for Agents)", "limited"),
    ],
  },
  {
    id: "control",
    ja: "統制",
    en: "Govern and secure",
    items: [
      s("Agent 365 Cost Management", "Agent 365 Cost Management", "preview"),
      s("Agent 365 Business Analytics", "Agent 365 Business Analytics", "limited"),
      s("Entra Agent ID（ローカル エージェント）", "Entra Agent ID for local agents", "preview"),
      s("MCP Firewall", "MCP Firewall", "preview"),
      s("ローカル エージェントのランタイム保護", "Runtime protection for local agents", "ga"),
      s("Microsoft Perception", "Microsoft Perception", "ga"),
      s("Codename MDASH", "Codename MDASH", "limited"),
    ],
  },
  {
    id: "infra",
    ja: "基盤",
    en: "Infrastructure",
    items: [
      s("Cobalt 200", "Cobalt 200", "ga"),
      s("Maia 300（2027 年に量産配備）", "Maia 300 (production deployments in 2027)"),
      s("AKS の Agent Sandbox・Agent Grid", "Agent Sandbox for AKS, Agent Grid", "preview"),
      s("Azure HorizonDB", "Azure HorizonDB", "ga"),
      s("Fabric HorizonDB", "Fabric HorizonDB", "preview"),
      s("Rayfin と Fabric apps", "Rayfin and Fabric apps", "ga"),
      s("Windows Server 2028", "Windows Server 2028", "preview"),
    ],
  },
];
