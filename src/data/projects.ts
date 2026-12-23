type Localized = { ja: string; en: string };

export type Project = {
  title: string;
  description: Localized;
  tech: string[];
  github?: string;
  demo?: string;
  docs?: string;
  /** Slug of a post in content/blog/{locale}/ */
  article?: string;
  links?: { href: string; label: Localized }[];
};

const amazon: Localized = { ja: "Amazon で見る", en: "View on Amazon" };
const publisher: Localized = { ja: "出版社のページ", en: "Publisher's page" };

export const books: Project[] = [
  {
    title: "Microsoft認定資格試験テキスト AI-103",
    description: {
      ja: "『Microsoft認定資格試験テキスト AI-103：Azure AI Apps and Agents Developer Associate』（SBクリエイティブ、2026年12月刊行）の共著者。Microsoft Foundry を使った生成 AI アプリと AI エージェントの設計・実装・評価・監視・ガバナンスを問う試験の対策書。日本マイクロソフトの著者陣が実践例とともに解説し、各章末に練習問題、巻末に模擬試験を収録している。",
      en: "Co-author of 'Microsoft Certified Exam Textbook AI-103: Azure AI Apps and Agents Developer Associate' (SB Creative, Dec 2026), a Japanese study guide for the exam on designing, implementing, evaluating, monitoring, and governing generative AI apps and agents built with Microsoft Foundry. Written by Microsoft Japan staff who work on Azure, it explains each topic with practical examples, ends every chapter with practice questions, and closes with a mock exam.",
    },
    tech: ["Azure", "Microsoft Foundry", "Generative AI", "AI Agents"],
    links: [
      { href: "https://www.amazon.co.jp/dp/4815638144", label: amazon },
      { href: "https://www.sbcr.jp/product/4815638146/", label: publisher },
    ],
  },
  {
    title: "Microsoft認定資格試験テキスト AI-900",
    description: {
      ja: "『Microsoft認定資格試験テキスト AI-900：Microsoft Azure AI Fundamentals』（SBクリエイティブ、2026年2月刊行）の共著者。日本マイクロソフトの現役エンジニア陣による AI と Azure AI サービスの入門解説書。",
      en: "Co-author of 'Microsoft Certified Exam Textbook AI-900: Microsoft Azure AI Fundamentals' (SB Creative, Feb 2026). An introductory guide to AI and Azure AI services written by active Microsoft Japan engineers.",
    },
    tech: ["Azure", "AI", "Machine Learning", "Cloud"],
    links: [
      { href: "https://www.amazon.co.jp/dp/4815638136", label: amazon },
      { href: "https://www.sbcr.jp/product/4815638139/", label: publisher },
    ],
  },
];

export const projects: Project[] = [
  {
    title: "Chronograph",
    description: {
      ja: "「もしこうだったら」を比べるための、版を管理できるグラフ計算ライブラリー。グラフの版を固定し、どの版からでも O(1) で枝分かれさせて、版どうしの差分を取ったり三方向マージしたりできる。最短路・連結成分・PageRank などの索引や Datalog・OWL 2 RL の推論結果は、版の変更に合わせて差分で更新する。コアは Rust で書き、型付きの Python バインディングと、ブラウザーの Playground で動く WebAssembly 版がある。",
      en: "Versioned graph computation for what-if questions. Freeze versions of a graph, branch from any of them in O(1), and diff or three-way merge them. Indexes for shortest paths, connectivity, PageRank and more, as well as Datalog and OWL 2 RL reasoning, are updated incrementally as versions change. The core is written in Rust, with typed Python bindings and a WebAssembly build that runs in a browser Playground.",
    },
    tech: ["Rust", "Python", "WebAssembly", "Incremental Graph Algorithms", "Knowledge Graphs"],
    github: "https://github.com/yoichiozaki/chronograph",
    demo: "https://yoichiozaki.github.io/chronograph/playground/",
    docs: "https://yoichiozaki.github.io/chronograph/",
  },
  {
    title: "NimNet",
    description: {
      ja: "Python の NetworkX にインスパイアされた、Nim 言語向けの包括的なネットワーク科学ライブラリー。71 のアルゴリズムモジュール、21 のグラフ生成モジュール、13 の入出力形式を備え、キャッシュ効率のよい CSR 表現と並列アルゴリズムも使える。アルゴリズムの動きを 1 ステップずつ追える可視化ツールをブラウザーで公開している。",
      en: "A comprehensive network science library for Nim, inspired by Python's NetworkX. It provides 71 algorithm modules, 21 graph generator modules, and 13 I/O formats, along with a cache-friendly CSR representation and parallel algorithms. An interactive visualizer in the browser steps through the algorithms.",
    },
    tech: ["Nim", "Graph Algorithms", "Network Science", "CSR"],
    github: "https://github.com/yoichiozaki/nimnet",
    demo: "https://yoichiozaki.github.io/nimnet/visualizer/",
    docs: "https://yoichiozaki.github.io/nimnet/",
  },
  {
    title: "Agent Optimizer Anatomy",
    description: {
      ja: "Microsoft Foundry の Agent Optimizer がホスト型エージェントに対して何をしているかを、エージェントの側から観測した実験一式。経費精算を審査するエージェントを最適化にかけてエージェントが受け取ったリクエストと設定を記録し、採点で見られていたものと費用を評価の記録とジョブの API から調べた。解説記事の数字は、すべてこのリポジトリーの生データからスクリプトで出している。",
      en: "Experiments that observe, from inside a hosted agent, what Agent Optimizer in Microsoft Foundry does to it. An agent that reviews expense reports was put through the optimizer while it logged the requests and configurations it received; what the scoring looked at and what it cost were traced through the evaluation records and the job API. Every number in the companion article is computed by scripts from the raw data in the repository.",
    },
    tech: ["Python", "Microsoft Foundry", "AI Agents", "Evaluation"],
    github: "https://github.com/yoichiozaki/agent-optimizer-anatomy",
    article: "agent-optimizer-anatomy",
  },
  {
    title: "PersonaAgent",
    description: {
      ja: "論文「PersonaAgent: When Large Language Models Agents Meet Personalization at Test Time」（Zhang et al., 2025）の手法の実装。シミュレーション・評価・勾配・書き換えを担う 4 つのエージェントが、ユーザーごとのペルソナ（システムプロンプト）をテキスト勾配降下で最適化し、モデルを再学習せずに応答を個人に合わせる。エピソード記憶と意味記憶を持ち、Microsoft Agent Framework、FastAPI、React で構築した。",
      en: "An implementation of the method in 'PersonaAgent: When Large Language Models Agents Meet Personalization at Test Time' (Zhang et al., 2025). Four agents for simulation, evaluation, gradient, and rewriting optimize each user's persona (system prompt) by textual gradient descent at test time, personalizing responses without retraining the model. It keeps episodic and semantic memory and is built with Microsoft Agent Framework, FastAPI, and React.",
    },
    tech: ["Python", "Microsoft Agent Framework", "FastAPI", "React", "AI Agents"],
    github: "https://github.com/yoichiozaki/PersonaAgent",
  },
  {
    title: "Physical AI Robot Sports",
    description: {
      ja: "物理シミュレーター MuJoCo 上でロボット同士を対戦させる AI を、エアホッケーと、8 自由度のロボットアームによるテニスの 2 題で作った。物理モデルで軌道を予測する制御に、強化学習（PPO）による戦術の選択と、減衰率や反発係数などを試合中に推定するオンライン適応を組み合わせている。エアホッケーでは、標準条件での勝率が物理予測だけの制御の 80% から 100% に上がった。",
      en: "AI for robot-versus-robot matches in the MuJoCo physics simulator, built for two games: air hockey, and tennis between 8-DoF robot arms. Control that predicts trajectories with a physics model is combined with strategy selection learned by reinforcement learning (PPO) and online adaptation that estimates parameters such as damping and restitution during a match. In air hockey, the win rate under standard conditions rose from 80% with physics-based prediction alone to 100%.",
    },
    tech: ["Python", "MuJoCo", "Reinforcement Learning", "Robotics"],
    github: "https://github.com/yoichiozaki/physical-ai-robot-sports",
  },
  {
    title: "Personal Blog",
    description: {
      ja: "Next.js + MDX + Tailwind CSS で構築した個人ブログ・ポートフォリオサイト（このサイト）。日英バイリンガルとダークモードに対応し、記事には操作できる可視化、Archify で描いた図、Remotion とローカルの音声合成で作った解説動画を埋め込める。GitHub Pages で静的に配信している。",
      en: "A personal blog and portfolio site built with Next.js + MDX + Tailwind CSS (this site). It supports Japanese and English and dark mode, and posts can embed interactive visualizations, Archify diagrams, and explainer videos made with Remotion and local text-to-speech. It is statically exported and hosted on GitHub Pages.",
    },
    tech: ["Next.js", "TypeScript", "Tailwind CSS", "MDX", "Remotion"],
    github: "https://github.com/yoichiozaki/yoichiozaki.github.io",
    demo: "https://yoichiozaki.github.io",
  },
];
