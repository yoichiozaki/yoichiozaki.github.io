import { MDXRemote } from "next-mdx-remote/rsc";
import type { ComponentProps, ReactNode } from "react";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypePrettyCode from "rehype-pretty-code";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import Link from "next/link";
import { type Locale, locales } from "@/i18n/config";
import { getPostBySlug, getAllSlugs } from "@/lib/blog";
import { notFound } from "next/navigation";
import { CodeBlock } from "@/components/CodeBlock";
import { Mermaid } from "@/components/Mermaid";
import { ArticleVideo } from "@/components/ArticleVideo";
import { ArchifyDiagram } from "@/components/ArchifyDiagram";
import { CodexRoleShares, MicrosoftUsageRanges } from "@/components/TokenBudgetFigures";
import { AgentOptimizerChart } from "@/components/AgentOptimizerChart";
import { AgentOptimizerEvolution } from "@/components/AgentOptimizerEvolution";
import { AgentOptimizerBaselineFiles } from "@/components/AgentOptimizerBaselineFiles";
import { AgentOptimizerIconLegend } from "@/components/AgentOptimizerIconLegend";
import { AgentOptimizerSkipRule } from "@/components/AgentOptimizerSkipRule";
import { AgentOptimizerVersionFlow } from "@/components/AgentOptimizerVersionFlow";
import { AgenticBoundaryWalkthrough } from "@/components/AgenticBoundaryWalkthrough";
import { AgenticDetour, AgenticErrorsTogether } from "@/components/AgenticPlayFigures";
import { AgenticRefundWalkthrough } from "@/components/AgenticRefundWalkthrough";
import { GepaStep, GepaWalkthrough } from "@/components/GepaWalkthrough";
import { WalkthroughStep } from "@/components/scroll-walkthrough";
import { ProseTable } from "@/components/ProseTable";
import { remarkMermaid } from "@/lib/remark-mermaid";
import { SeattleVancouverMap } from "@/components/StorytellingMapLazy";
import {
  InteractiveDemo,
  FortyYenAnswer,
  GoRoutineVisualizer,
  GCVisualizer,
  GCTaxonomy,
  CircularRefDiagram,
  FragmentationDiagram,
  GenerationalHeapDiagram,
  ConcurrencyTimeline,
  PythonHybridDiagram,
  GCTimelineDiagram,
  BPlusTreeVisualizer,
  IndexTaxonomy,
  BTreeComparison,
  LSMWritePath,
  DiskIOComparison,
  DBIndexStrategies,
  EventLoopVisualizer,
  ConcurrencyTaxonomy,
  EventLoopCycle,
  CoroutineStateMachine,
  AsyncComparison,
  TypeSystemTaxonomy,
  StructuralVsNominal,
  TypeInferenceVisualizer,
  TypeSystemComparison,
  PaxosSimulator,
  RaftSimulator,
  PBFTSimulator,
  ConsensusTimeline,
  TwoPhaseCommitDiagram,
  ConsensusComparisonTable,
  FLPDiagram,
  RaftStateTransition,
  InvertedIndexVisualizer,
  TFIDFCalculator,
  SearchEnginePipeline,
  TokenizationDiagram,
  TFIDFDiagram,
  BooleanQueryDiagram,
  LLMTimeline,
  TransformerArchitecture,
  TrainingPipeline,
  ScalingLawsDiagram,
  LLMFamilyTree,
  BPETokenizationDiagram,
  SelfAttentionVisualizer,
  TextGenerationDemo,
  PositionalEncodingDiagram,
  PreLNvsPostLN,
  MultiHeadAttentionDiagram,
  CausalMaskDiagram,
  SwiGLUDiagram,
  RoPEDiagram,
  TransformerBlockVisualizer,
  ParadigmTimeline,
  ParadigmTaxonomy,
  ImperativeVsDeclarative,
  LambdaCalculusVisualizer,
  OOPVisualizer,
  ParadigmComparison,
  TestRunnerVisualizer,
  GraphTraversalVisualizer,
  DijkstraVisualizer,
  GraphRepresentationDiagram,
  TraversalComparisonTable,
  TraversalApplicationsDiagram,
  GraphComplexityTable,
  RandomWalk1DVisualizer,
  RandomWalkGraphVisualizer,
  PageRankVisualizer,
  MapReduceVisualizer,
  MapReduceArchitecture,
  FaultToleranceDiagram,
  MapReduceComparison,
  MapReduceTimeline,
  BytecodeExecutionVisualizer,
  StackVsRegisterComparison,
  JITTieringVisualizer,
  AgenticWorkflowVisualizer,
  SequentialPatternDiagram,
  ConcurrentPatternDiagram,
  ConditionalPatternDiagram,
  HandoffPatternDiagram,
  WriterCriticPatternDiagram,
  GroupChatPatternDiagram,
  BSPVisualizer,
  BSPArchitectureDiagram,
  GraphRAGPipelineVisualizer,
  CommunityDetectionVisualizer,
  CommunityDetectionTimeline,
  AlgorithmComparisonTable,
  ModularityConceptDiagram,
  ResolutionLimitDiagram,
  DetectabilityThresholdDiagram,
  AdvancedCDTimeline,
  MotifCatalog,
  MultiplexNetworkDiagram,
  AdvancedCDComparisonTable,
  CommunityLifecycleDiagram,
  MotifWeightedAdjacencyDiagram,
  EdgeVsTriangleDiagram,
  MotifCommunityVisualizer,
  TemporalCommunityVisualizer,
  MCPProtocolVisualizer,
  HNSWSearchVisualizer,
  ProductQuantizationVisualizer,
  IoUringRingVisualizer,
  SyscallCostVisualizer,
  StreamingCommunityVisualizer,
  StreamingCDTimeline,
  BatchVsStreamingDiagram,
  StreamingCDComparisonTable,
  StreamingDesignSpaceDiagram,
  TILESProcessDiagram,
  DeltaScreeningDiagram,
  ClaudeCodeLoopVisualizer,
  ConversationAxesTaxonomy,
  DeterminismSpectrum,
  TurnTakingLatencyDiagram,
  EvalMetricMatrix,
  ConversationBreakdownVisualizer,
  TaskSchedulingVisualizer,
  LLMLoadBalancerLab,
  SignalStalenessLab,
  PrefixCacheRoutingVisualizer,
  ContinuousBatchingVisualizer,
  LBLayerMap,
  LBMetricMap,
  LBPolicyComparison,
  QueueingKneeCurve,
  RetryAmplificationDiagram,
  HedgingTimeline,
  AgentTrafficShape,
  DuckDBVectorPlayground,
  DuckDBPipelineVisualizer,
  DuckDBMorselVisualizer,
  DuckDBCompressionLab,
  ARTNodeVisualizer,
  DuckDBArchitecture,
  StringTLayout,
  RowGroupLayout,
  MVCCVersionDiagram,
  RadixPartitionDiagram,
  VectorSizeTradeoff,
  SQLTokenizerVisualizer,
  SQLPipelineVisualizer,
  VolcanoIteratorVisualizer,
  JoinOrderDPVisualizer,
  SlottedPageVisualizer,
  BufferPoolVisualizer,
  SpillVisualizer,
  ExecutionModelComparison,
  AccessPathComparison,
  PlanSpaceTable,
  CardinalityErrorDiagram,
  HeapTupleAnatomy,
  ProtobufWireVisualizer,
  WireFormatLab,
  ApiLatencyBudgetLab,
  ADTStateSpace,
  ADTExhaustivenessLab,
  ADTBoundaryLab,
  ADTExtensionMatrix,
  DPRecursionTreeVisualizer,
  DPTableFillVisualizer,
  KnapsackDPVisualizer,
  LCSGridVisualizer,
  LISVisualizer,
  BitmaskTSPVisualizer,
  DPDesignSteps,
  DPPatternTable,
  DPOptimizationTable,
  MemoVsTabulation,
  GreedyFailureDiagram,
  GaleShapleyVisualizer,
  BlockingPairExplorer,
  StableLatticeExplorer,
  MatchingStrategyLab,
  RandomMarketLab,
  ResidencyMatchVisualizer,
  MatchingTimeline,
  SchoolChoiceTradeoff,
  OntologyInterpretationMap,
  SemanticViewWalkthrough,
  JudgeGateSimulator,
  BoundarySwapLab,
  DelegationWidthLab,
  CapabilityLeverMap,
  SortKeyStrategyLab,
  GridPaginationVisualizer,
  IgniteKeynoteTimeline,
  IgniteStatusChart,
  IgniteAnnouncementExplorer,
  IgniteStackMap,
  IgniteCopilotTcoChart,
  IgniteModelCostChart,
  IgnitePatchTuesdayChart,
  IgniteSupplyAuthorityMap,
  IgniteCashFlowChart,
} from "@/components/interactive";

const rehypePrettyCodeOptions = {
  theme: { dark: "github-dark", light: "github-light" },
};

function getMdxComponents(locale: string) {
  return {
    pre: CodeBlock,
    table: (props: ComponentProps<"table">) => <ProseTable {...props} locale={locale} />,
    Mermaid,
    ArticleVideo: ({ slug }: { slug: string }) => <ArticleVideo slug={slug} locale={locale} />,
    ArchifyDiagram: ({ slug, name }: { slug: string; name: string }) => (
      <ArchifyDiagram slug={slug} name={name} locale={locale} />
    ),
    MicrosoftUsageRanges: () => <MicrosoftUsageRanges locale={locale} />,
    CodexRoleShares: () => <CodexRoleShares locale={locale} />,
    AgentOptimizerChart: ({ name }: { name: string }) => <AgentOptimizerChart name={name} locale={locale} />,
    AgentOptimizerEvolution: () => <AgentOptimizerEvolution locale={locale} />,
    AgentOptimizerBaselineFiles: () => <AgentOptimizerBaselineFiles locale={locale} />,
    AgentOptimizerIconLegend: () => <AgentOptimizerIconLegend locale={locale} />,
    AgentOptimizerSkipRule: () => <AgentOptimizerSkipRule locale={locale} />,
    AgentOptimizerVersionFlow: () => <AgentOptimizerVersionFlow locale={locale} />,
    GepaWalkthrough: ({ children }: { children: ReactNode }) => <GepaWalkthrough locale={locale}>{children}</GepaWalkthrough>,
    GepaStep,
    AgenticRefundWalkthrough: ({ children }: { children: ReactNode }) => (
      <AgenticRefundWalkthrough locale={locale}>{children}</AgenticRefundWalkthrough>
    ),
    AgenticBoundaryWalkthrough: ({ children }: { children: ReactNode }) => (
      <AgenticBoundaryWalkthrough locale={locale}>{children}</AgenticBoundaryWalkthrough>
    ),
    WalkthroughStep,
    AgenticDetour: () => <AgenticDetour locale={locale} />,
    AgenticErrorsTogether: () => <AgenticErrorsTogether locale={locale} />,
    SeattleVancouverMap: () => <SeattleVancouverMap locale={locale} />,
    InteractiveDemo,
    FortyYenAnswer: ({ children }: { children: ReactNode }) => <FortyYenAnswer locale={locale}>{children}</FortyYenAnswer>,
    GoRoutineVisualizer: () => <GoRoutineVisualizer locale={locale} />,
    GCVisualizer: () => <GCVisualizer locale={locale} />,
    GCTaxonomy: () => <GCTaxonomy locale={locale} />,
    CircularRefDiagram: () => <CircularRefDiagram locale={locale} />,
    FragmentationDiagram: () => <FragmentationDiagram locale={locale} />,
    GenerationalHeapDiagram: () => <GenerationalHeapDiagram locale={locale} />,
    ConcurrencyTimeline: () => <ConcurrencyTimeline locale={locale} />,
    PythonHybridDiagram: () => <PythonHybridDiagram locale={locale} />,
    GCTimelineDiagram: () => <GCTimelineDiagram locale={locale} />,
    BPlusTreeVisualizer: () => <BPlusTreeVisualizer locale={locale} />,
    IndexTaxonomy: () => <IndexTaxonomy locale={locale} />,
    BTreeComparison: () => <BTreeComparison locale={locale} />,
    LSMWritePath: () => <LSMWritePath locale={locale} />,
    DiskIOComparison: () => <DiskIOComparison locale={locale} />,
    DBIndexStrategies: () => <DBIndexStrategies locale={locale} />,
    EventLoopVisualizer: () => <EventLoopVisualizer locale={locale} />,
    ConcurrencyTaxonomy: () => <ConcurrencyTaxonomy locale={locale} />,
    EventLoopCycle: () => <EventLoopCycle locale={locale} />,
    CoroutineStateMachine: () => <CoroutineStateMachine locale={locale} />,
    AsyncComparison: () => <AsyncComparison locale={locale} />,
    TypeSystemTaxonomy: () => <TypeSystemTaxonomy locale={locale} />,
    StructuralVsNominal: () => <StructuralVsNominal locale={locale} />,
    TypeInferenceVisualizer: () => <TypeInferenceVisualizer locale={locale} />,
    TypeSystemComparison: () => <TypeSystemComparison locale={locale} />,
    PaxosSimulator: () => <PaxosSimulator locale={locale} />,
    RaftSimulator: () => <RaftSimulator locale={locale} />,
    PBFTSimulator: () => <PBFTSimulator locale={locale} />,
    ConsensusTimeline: () => <ConsensusTimeline locale={locale} />,
    TwoPhaseCommitDiagram: () => <TwoPhaseCommitDiagram locale={locale} />,
    ConsensusComparisonTable: () => <ConsensusComparisonTable locale={locale} />,
    FLPDiagram: () => <FLPDiagram locale={locale} />,
    RaftStateTransition: () => <RaftStateTransition locale={locale} />,
    InvertedIndexVisualizer: () => <InvertedIndexVisualizer locale={locale} />,
    TFIDFCalculator: () => <TFIDFCalculator locale={locale} />,
    SearchEnginePipeline: () => <SearchEnginePipeline locale={locale} />,
    TokenizationDiagram: () => <TokenizationDiagram locale={locale} />,
    TFIDFDiagram: () => <TFIDFDiagram locale={locale} />,
    BooleanQueryDiagram: () => <BooleanQueryDiagram locale={locale} />,
    LLMTimeline: () => <LLMTimeline locale={locale} />,
    TransformerArchitecture: () => <TransformerArchitecture locale={locale} />,
    TrainingPipeline: () => <TrainingPipeline locale={locale} />,
    ScalingLawsDiagram: () => <ScalingLawsDiagram locale={locale} />,
    LLMFamilyTree: () => <LLMFamilyTree locale={locale} />,
    BPETokenizationDiagram: () => <BPETokenizationDiagram locale={locale} />,
    SelfAttentionVisualizer: () => <SelfAttentionVisualizer locale={locale} />,
    TextGenerationDemo: () => <TextGenerationDemo locale={locale} />,
    PositionalEncodingDiagram: () => <PositionalEncodingDiagram locale={locale} />,
    PreLNvsPostLN: () => <PreLNvsPostLN locale={locale} />,
    MultiHeadAttentionDiagram: () => <MultiHeadAttentionDiagram locale={locale} />,
    CausalMaskDiagram: () => <CausalMaskDiagram locale={locale} />,
    SwiGLUDiagram: () => <SwiGLUDiagram locale={locale} />,
    RoPEDiagram: () => <RoPEDiagram locale={locale} />,
    TransformerBlockVisualizer: () => <TransformerBlockVisualizer locale={locale} />,
    ParadigmTimeline: () => <ParadigmTimeline locale={locale} />,
    ParadigmTaxonomy: () => <ParadigmTaxonomy locale={locale} />,
    ImperativeVsDeclarative: () => <ImperativeVsDeclarative locale={locale} />,
    LambdaCalculusVisualizer: () => <LambdaCalculusVisualizer locale={locale} />,
    OOPVisualizer: () => <OOPVisualizer locale={locale} />,
    ParadigmComparison: () => <ParadigmComparison locale={locale} />,
    TestRunnerVisualizer: () => <TestRunnerVisualizer locale={locale} />,
    GraphTraversalVisualizer: () => <GraphTraversalVisualizer locale={locale} />,
    DijkstraVisualizer: () => <DijkstraVisualizer locale={locale} />,
    GraphRepresentationDiagram: () => <GraphRepresentationDiagram locale={locale} />,
    TraversalComparisonTable: () => <TraversalComparisonTable locale={locale} />,
    TraversalApplicationsDiagram: () => <TraversalApplicationsDiagram locale={locale} />,
    GraphComplexityTable: () => <GraphComplexityTable locale={locale} />,
    RandomWalk1DVisualizer: () => <RandomWalk1DVisualizer locale={locale} />,
    RandomWalkGraphVisualizer: () => <RandomWalkGraphVisualizer locale={locale} />,
    PageRankVisualizer: () => <PageRankVisualizer locale={locale} />,
    MapReduceVisualizer: () => <MapReduceVisualizer locale={locale} />,
    MapReduceArchitecture: () => <MapReduceArchitecture locale={locale} />,
    FaultToleranceDiagram: () => <FaultToleranceDiagram locale={locale} />,
    MapReduceComparison: () => <MapReduceComparison locale={locale} />,
    MapReduceTimeline: () => <MapReduceTimeline locale={locale} />,
    BytecodeExecutionVisualizer: () => <BytecodeExecutionVisualizer locale={locale} />,
    StackVsRegisterComparison: () => <StackVsRegisterComparison locale={locale} />,
    JITTieringVisualizer: () => <JITTieringVisualizer locale={locale} />,
    AgenticWorkflowVisualizer: () => <AgenticWorkflowVisualizer locale={locale} />,
    SequentialPatternDiagram: () => <SequentialPatternDiagram locale={locale} />,
    ConcurrentPatternDiagram: () => <ConcurrentPatternDiagram locale={locale} />,
    ConditionalPatternDiagram: () => <ConditionalPatternDiagram locale={locale} />,
    HandoffPatternDiagram: () => <HandoffPatternDiagram locale={locale} />,
    WriterCriticPatternDiagram: () => <WriterCriticPatternDiagram locale={locale} />,
    GroupChatPatternDiagram: () => <GroupChatPatternDiagram locale={locale} />,
    BSPVisualizer: () => <BSPVisualizer locale={locale} />,
    BSPArchitectureDiagram: () => <BSPArchitectureDiagram locale={locale} />,
    GraphRAGPipelineVisualizer: () => <GraphRAGPipelineVisualizer locale={locale} />,
    CommunityDetectionVisualizer: () => <CommunityDetectionVisualizer locale={locale} />,
    CommunityDetectionTimeline: () => <CommunityDetectionTimeline locale={locale} />,
    AlgorithmComparisonTable: () => <AlgorithmComparisonTable locale={locale} />,
    ModularityConceptDiagram: () => <ModularityConceptDiagram locale={locale} />,
    ResolutionLimitDiagram: () => <ResolutionLimitDiagram locale={locale} />,
    DetectabilityThresholdDiagram: () => <DetectabilityThresholdDiagram locale={locale} />,
    AdvancedCDTimeline: () => <AdvancedCDTimeline locale={locale} />,
    MotifCatalog: () => <MotifCatalog locale={locale} />,
    MultiplexNetworkDiagram: () => <MultiplexNetworkDiagram locale={locale} />,
    AdvancedCDComparisonTable: () => <AdvancedCDComparisonTable locale={locale} />,
    CommunityLifecycleDiagram: () => <CommunityLifecycleDiagram locale={locale} />,
    MotifWeightedAdjacencyDiagram: () => <MotifWeightedAdjacencyDiagram locale={locale} />,
    EdgeVsTriangleDiagram: () => <EdgeVsTriangleDiagram locale={locale} />,
    MotifCommunityVisualizer: () => <MotifCommunityVisualizer locale={locale} />,
    TemporalCommunityVisualizer: () => <TemporalCommunityVisualizer locale={locale} />,
    MCPProtocolVisualizer: () => <MCPProtocolVisualizer locale={locale} />,
    HNSWSearchVisualizer: () => <HNSWSearchVisualizer locale={locale} />,
    ProductQuantizationVisualizer: () => <ProductQuantizationVisualizer locale={locale} />,
    IoUringRingVisualizer: () => <IoUringRingVisualizer locale={locale} />,
    SyscallCostVisualizer: () => <SyscallCostVisualizer locale={locale} />,
    StreamingCommunityVisualizer: () => <StreamingCommunityVisualizer locale={locale} />,
    StreamingCDTimeline: () => <StreamingCDTimeline locale={locale} />,
    BatchVsStreamingDiagram: () => <BatchVsStreamingDiagram locale={locale} />,
    StreamingCDComparisonTable: () => <StreamingCDComparisonTable locale={locale} />,
    StreamingDesignSpaceDiagram: () => <StreamingDesignSpaceDiagram locale={locale} />,
    TILESProcessDiagram: () => <TILESProcessDiagram locale={locale} />,
    DeltaScreeningDiagram: () => <DeltaScreeningDiagram locale={locale} />,
    ClaudeCodeLoopVisualizer: () => <ClaudeCodeLoopVisualizer locale={locale} />,
    ConversationAxesTaxonomy: () => <ConversationAxesTaxonomy locale={locale} />,
    DeterminismSpectrum: () => <DeterminismSpectrum locale={locale} />,
    TurnTakingLatencyDiagram: () => <TurnTakingLatencyDiagram locale={locale} />,
    EvalMetricMatrix: () => <EvalMetricMatrix locale={locale} />,
    ConversationBreakdownVisualizer: () => (
      <ConversationBreakdownVisualizer locale={locale} />
    ),
    TaskSchedulingVisualizer: () => (
      <TaskSchedulingVisualizer locale={locale} />
    ),
    LLMLoadBalancerLab: () => <LLMLoadBalancerLab locale={locale} />,
    SignalStalenessLab: () => <SignalStalenessLab locale={locale} />,
    PrefixCacheRoutingVisualizer: () => (
      <PrefixCacheRoutingVisualizer locale={locale} />
    ),
    ContinuousBatchingVisualizer: () => (
      <ContinuousBatchingVisualizer locale={locale} />
    ),
    LBLayerMap: () => <LBLayerMap locale={locale} />,
    LBMetricMap: () => <LBMetricMap locale={locale} />,
    LBPolicyComparison: () => <LBPolicyComparison locale={locale} />,
    QueueingKneeCurve: () => <QueueingKneeCurve locale={locale} />,
    RetryAmplificationDiagram: () => (
      <RetryAmplificationDiagram locale={locale} />
    ),
    HedgingTimeline: () => <HedgingTimeline locale={locale} />,
    AgentTrafficShape: () => <AgentTrafficShape locale={locale} />,
    DuckDBVectorPlayground: () => <DuckDBVectorPlayground locale={locale} />,
    DuckDBPipelineVisualizer: () => <DuckDBPipelineVisualizer locale={locale} />,
    DuckDBMorselVisualizer: () => <DuckDBMorselVisualizer locale={locale} />,
    DuckDBCompressionLab: () => <DuckDBCompressionLab locale={locale} />,
    ARTNodeVisualizer: () => <ARTNodeVisualizer locale={locale} />,
    DuckDBArchitecture: () => <DuckDBArchitecture locale={locale} />,
    StringTLayout: () => <StringTLayout locale={locale} />,
    RowGroupLayout: () => <RowGroupLayout locale={locale} />,
    MVCCVersionDiagram: () => <MVCCVersionDiagram locale={locale} />,
    RadixPartitionDiagram: () => <RadixPartitionDiagram locale={locale} />,
    VectorSizeTradeoff: () => <VectorSizeTradeoff locale={locale} />,
    SQLTokenizerVisualizer: () => <SQLTokenizerVisualizer locale={locale} />,
    SQLPipelineVisualizer: () => <SQLPipelineVisualizer locale={locale} />,
    VolcanoIteratorVisualizer: () => (
      <VolcanoIteratorVisualizer locale={locale} />
    ),
    JoinOrderDPVisualizer: () => <JoinOrderDPVisualizer locale={locale} />,
    SlottedPageVisualizer: () => <SlottedPageVisualizer locale={locale} />,
    BufferPoolVisualizer: () => <BufferPoolVisualizer locale={locale} />,
    SpillVisualizer: () => <SpillVisualizer locale={locale} />,
    ExecutionModelComparison: () => <ExecutionModelComparison locale={locale} />,
    AccessPathComparison: () => <AccessPathComparison locale={locale} />,
    PlanSpaceTable: () => <PlanSpaceTable locale={locale} />,
    CardinalityErrorDiagram: () => <CardinalityErrorDiagram locale={locale} />,
    HeapTupleAnatomy: () => <HeapTupleAnatomy locale={locale} />,
    ProtobufWireVisualizer: () => <ProtobufWireVisualizer locale={locale} />,
    WireFormatLab: () => <WireFormatLab locale={locale} />,
    ApiLatencyBudgetLab: () => <ApiLatencyBudgetLab locale={locale} />,
    ADTStateSpace: () => <ADTStateSpace locale={locale} />,
    ADTExhaustivenessLab: () => <ADTExhaustivenessLab locale={locale} />,
    ADTBoundaryLab: () => <ADTBoundaryLab locale={locale} />,
    ADTExtensionMatrix: () => <ADTExtensionMatrix locale={locale} />,
    DPRecursionTreeVisualizer: () => (
      <DPRecursionTreeVisualizer locale={locale} />
    ),
    DPTableFillVisualizer: () => <DPTableFillVisualizer locale={locale} />,
    KnapsackDPVisualizer: () => <KnapsackDPVisualizer locale={locale} />,
    LCSGridVisualizer: () => <LCSGridVisualizer locale={locale} />,
    LISVisualizer: () => <LISVisualizer locale={locale} />,
    BitmaskTSPVisualizer: () => <BitmaskTSPVisualizer locale={locale} />,
    DPDesignSteps: () => <DPDesignSteps locale={locale} />,
    DPPatternTable: () => <DPPatternTable locale={locale} />,
    DPOptimizationTable: () => <DPOptimizationTable locale={locale} />,
    MemoVsTabulation: () => <MemoVsTabulation locale={locale} />,
    GreedyFailureDiagram: () => <GreedyFailureDiagram locale={locale} />,
    GaleShapleyVisualizer: () => <GaleShapleyVisualizer locale={locale} />,
    BlockingPairExplorer: () => <BlockingPairExplorer locale={locale} />,
    StableLatticeExplorer: () => <StableLatticeExplorer locale={locale} />,
    MatchingStrategyLab: () => <MatchingStrategyLab locale={locale} />,
    RandomMarketLab: () => <RandomMarketLab locale={locale} />,
    ResidencyMatchVisualizer: () => <ResidencyMatchVisualizer locale={locale} />,
    MatchingTimeline: () => <MatchingTimeline locale={locale} />,
    SchoolChoiceTradeoff: () => <SchoolChoiceTradeoff locale={locale} />,
    OntologyInterpretationMap: () => <OntologyInterpretationMap locale={locale} />,
    SemanticViewWalkthrough: () => <SemanticViewWalkthrough locale={locale} />,
    JudgeGateSimulator: () => <JudgeGateSimulator locale={locale} />,
    BoundarySwapLab: () => <BoundarySwapLab locale={locale} />,
    DelegationWidthLab: () => <DelegationWidthLab locale={locale} />,
    CapabilityLeverMap: () => <CapabilityLeverMap locale={locale} />,
    SortKeyStrategyLab: () => <SortKeyStrategyLab locale={locale} />,
    GridPaginationVisualizer: () => <GridPaginationVisualizer locale={locale} />,
    IgniteKeynoteTimeline: () => <IgniteKeynoteTimeline locale={locale} />,
    IgniteStatusChart: () => <IgniteStatusChart locale={locale} />,
    IgniteAnnouncementExplorer: () => <IgniteAnnouncementExplorer locale={locale} />,
    IgniteStackMap: () => <IgniteStackMap locale={locale} />,
    IgniteCopilotTcoChart: () => <IgniteCopilotTcoChart locale={locale} />,
    IgniteModelCostChart: () => <IgniteModelCostChart locale={locale} />,
    IgnitePatchTuesdayChart: () => <IgnitePatchTuesdayChart locale={locale} />,
    IgniteSupplyAuthorityMap: () => <IgniteSupplyAuthorityMap locale={locale} />,
    IgniteCashFlowChart: () => <IgniteCashFlowChart locale={locale} />,
  };
}

export async function generateStaticParams() {
  const params: { locale: string; slug: string }[] = [];
  for (const locale of locales) {
    const slugs = getAllSlugs(locale);
    for (const slug of slugs) {
      params.push({ locale, slug });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const post = getPostBySlug(slug, locale as Locale);
  if (!post) return {};
  return {
    title: post.title,
    description: post.description,
    openGraph: {
      title: post.title,
      description: post.description,
      type: "article",
      publishedTime: post.date,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const post = getPostBySlug(slug, locale as Locale);

  if (!post) {
    notFound();
  }

  return (
    <article className="space-y-8">
      <header className="space-y-4">
        <Link
          href={`/${locale}/blog`}
          className="group inline-flex items-center gap-1 font-mono text-xs text-muted-foreground transition-colors hover:text-accent"
        >
          <span className="transition-transform group-hover:-translate-x-0.5">
            ←
          </span>
          {locale === "ja" ? "記事一覧" : "All posts"}
        </Link>
        <time className="block font-mono text-sm text-muted-foreground">
          {post.date}
        </time>
        <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          {post.title}
        </h1>
        <p className="text-lg text-muted-foreground">{post.description}</p>
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-border bg-muted/40 px-2.5 py-0.5 text-xs text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </header>
      <div className="prose prose-neutral dark:prose-invert max-w-none">
        <MDXRemote
          source={post.content}
          components={getMdxComponents(locale)}
          options={{
            mdxOptions: {
              remarkPlugins: [remarkMermaid, remarkGfm, remarkMath],
              rehypePlugins: [rehypeKatex, [rehypePrettyCode, rehypePrettyCodeOptions]],
            },
          }}
        />
      </div>
    </article>
  );
}
