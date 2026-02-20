# Plan: CrossLister — 跨境电商多 Agent 运营助手

## 项目定位

**一句话**：一个 AI 多 Agent 驱动的跨境电商 listing 工具，帮助中小卖家一键生成多平台、多语言的优化 listing。

**与 Helium 10 / Jungle Scout 的差异化**：
- 它们是**数据工具**（给你看数据，你自己操作）→ CrossLister 是**Agent 工具**（你告诉它目标，它帮你完成）
- 它们以 Amazon 单平台为核心 → CrossLister 原生支持**多平台**（Amazon + Shopify + TikTok Shop）
- 它们的 AI 只是辅助功能 → CrossLister 的 AI Agent 是**核心架构**
- 它们最便宜 $39/月 → CrossLister 定位 **$19-49/月**，服务中小卖家

**目标用户**：中小跨境电商卖家（月销 $1K-$50K），特别是中国出海卖家

**学习目标覆盖**：
| Agent 技能 | 在产品中的体现 |
|-----------|--------------|
| Tool Use | 调用 Amazon SP-API、Shopify API、翻译 API、搜索 API |
| Memory | 卖家品牌调性、历史 listing 表现、用户偏好 |
| RAG | 平台规则知识库、SEO 最佳实践、品类关键词库 |
| Multi-Agent | 5 个专家 Agent 协作完成 listing 流程 |
| 状态管理 | LangGraph 式工作流（调研→生成→优化→审核→发布） |

---

## 核心 Agent 架构

```
用户输入：商品信息（图片/标题/描述） + 目标市场（US/UK/JP...）
                    ↓
┌──────────────────────────────┐
│      Orchestrator Agent      │  流程控制 + 任务分配
│      (LangGraph State Graph) │
└──────────────┬───────────────┘
               ↓
┌──────────────────────────────┐
│     1. Research Agent        │  市场调研 + 竞品分析
│     Tools:                   │
│       - search_amazon()      │  搜索同类商品 listing
│       - analyze_competitors()│  提取 Top 10 listing 的关键词/结构
│       - get_search_volume()  │  关键词搜索量查询
│     Output: 市场调研报告       │
└──────────────┬───────────────┘
               ↓
┌──────────────────────────────┐
│     2. Copywriter Agent      │  文案生成
│     Tools:                   │
│       - generate_title()     │  生成 SEO 优化标题
│       - generate_bullets()   │  生成卖点描述（5 bullets）
│       - generate_description()│ 生成详细描述
│     RAG: 品类 SEO 最佳实践    │
│     Memory: 卖家品牌调性      │
│     Output: 英文 listing 文案 │
└──────────────┬───────────────┘
               ↓
┌──────────────────────────────┐
│     3. Localizer Agent       │  多语言本地化
│     Tools:                   │
│       - translate()          │  翻译（非直译，营销本地化）
│       - adapt_keywords()     │  本地关键词替换
│       - check_cultural()     │  文化适配检查
│     RAG: 各市场语言规范       │
│     Output: 多语言 listing    │
└──────────────┬───────────────┘
               ↓
┌──────────────────────────────┐
│     4. Compliance Agent      │  合规审查
│     Tools:                   │
│       - check_prohibited()   │  检查违禁词/敏感词
│       - check_category_rules()│ 品类特殊规则检查
│       - check_char_limits()  │  字符数/格式合规
│     RAG: 平台政策知识库       │
│     Output: 合规报告 + 修改建议│
└──────────────┬───────────────┘
               ↓
┌──────────────────────────────┐
│     5. SEO Optimizer Agent   │  SEO 优化
│     Tools:                   │
│       - analyze_keywords()   │  关键词密度分析
│       - score_listing()      │  listing 质量评分
│       - suggest_improvements()│ 优化建议
│     Memory: 历史 listing 表现 │
│     Output: 最终优化 listing   │
└──────────────────────────────┘
               ↓
         用户审核 → 一键发布到各平台
```

---

## 技术栈

| 层级 | 技术选型 | 理由 |
|------|---------|------|
| **前端** | Next.js 16 + React 19 + Tailwind CSS v4 + shadcn/ui | 快速开发，组件生态成熟 |
| **后端/API** | Next.js Route Handlers (App Router) | 全栈统一，无需额外后端 |
| **Agent 框架** | 阶段 1-2 用裸 OpenAI-compatible API + 自建 ReAct Loop → 阶段 3+ 引入 LangGraph.js | 先理解原理，再用框架 |
| **LLM** | OpenAI-compatible API（支持自定义 baseURL 代理），工具定义层 provider-agnostic（Anthropic 格式定义，运行时转 OpenAI 格式） | 灵活切换 provider |
| **向量数据库** | Supabase pgvector（Phase 3+） | 免费层够用，JS 生态好 |
| **关系数据库** | Supabase PostgreSQL（Phase 2+） | 用户数据、listing 历史 |
| **认证** | Supabase Auth（Phase 2+） | 免费，和数据库一体 |
| **部署** | Vercel | Next.js 原生支持 |

---

## 分阶段开发计划

### Phase 1：单 Agent MVP（Week 1-3） ✅ 已完成
**学习目标：Tool Use 基础 + ReAct Agent Pattern**

**功能范围**：
- 用户输入商品信息（标题、描述、品类、目标市场、可选特性/价格区间）→ Copywriter Agent 生成多平台优化 listing
- Agent 使用 2 个 Tool：`search_keywords`（关键词调研）+ `check_listing_limits`（平台合规校验）
- LLM 自身生成文案（title + 5 bullets + description），Tool 负责调研和校验，各司其职
- 单页两栏布局：左侧表单输入，右侧 Agent 过程可视化 + 结果预览
- SSE 实时推送 Agent 每一步（thinking/tool_call/tool_result/output）

**实际项目结构**：
```
src/
├── app/
│   ├── layout.tsx                       # Root layout
│   ├── page.tsx                         # 单页应用：左栏表单 + 右栏结果（client component）
│   ├── globals.css                      # Tailwind v4 + 主题变量
│   └── api/agent/generate/route.ts      # POST → SSE stream，Agent 每步实时推送
├── components/
│   ├── ListingForm.tsx                  # 商品输入表单（11 个品类 + 5 个目标市场）
│   ├── ListingPreview.tsx               # 双 Tab 预览（格式化 + Raw JSON）
│   ├── AgentThinking.tsx                # Agent 步骤实时可视化
│   └── ui/                              # shadcn/ui 组件库
├── lib/
│   ├── agents/copywriter.ts             # Agent 配置、System Prompt、输出解析
│   ├── llm/claude.ts                    # ReAct Agent Loop（provider-agnostic）
│   └── tools/
│       ├── searchKeywords.ts            # search_keywords: 关键词调研（Phase 1 模拟数据）
│       └── checkLimits.ts               # check_listing_limits: 多平台字符/格式/违禁词校验（真实逻辑）
└── types/
    ├── listing.ts                       # ProductInput, GeneratedListing, ListingResult, AgentStep
    └── agent.ts                         # ToolDefinition, AgentConfig, ToolHandler
```

**核心架构决策**：
```
1. Provider-Agnostic Tool 层：工具定义用 Anthropic 格式（name + description + input_schema），
   运行时 toOpenAITools() 转为 OpenAI function calling 格式，便于后续切换 provider

2. ReAct Loop：LLM call → tool_calls? → execute tools → append results → loop → text-only? → done
   最大 6 轮迭代，通过 onStep 回调实时推送每步给前端

3. Agent Workflow（System Prompt 驱动）：
   search_keywords → 生成 listing → check_listing_limits → 不通过则修复重试 → 输出 JSON
```

**Phase 1 限制（Phase 2 解决）**：
- `search_keywords` 使用硬编码模拟数据（仅覆盖 kitchen/electronics/beauty + default 4 个品类）
- 无持久化、无用户认证、无历史记录
- 单 Agent（Copywriter），尚未拆分 Research/Compliance 等专职 Agent

**交付物**：可输入商品信息 → Agent 实时调研+生成+校验 → 输出优化 listing 的完整 MVP 页面

---

### Phase 2：加入 Memory + 多 Agent（Week 4-6）
**学习目标：Memory 管理 + Agent 拆分**

**新增功能**：
- 拆分为 Research Agent + Copywriter Agent（两个 Agent 串行协作）
- 加入 Memory：记住卖家的品牌调性、目标受众、过往偏好
- 用户可以「微调」生成结果，Agent 记住偏好

**关键实现**：
```
src/lib/
├── agents/
│   ├── orchestrator.ts    # 新增：Orchestrator（串行调度两个 Agent）
│   ├── research.ts        # 新增：Research Agent
│   └── copywriter.ts      # 改造：接收 research 结果
├── memory/
│   ├── store.ts           # Memory 存储（Supabase）
│   ├── userProfile.ts     # 用户画像渐进构建
│   └── listingHistory.ts  # 历史 listing 记录
└── tools/
    ├── search.ts          # 搜索工具封装
    └── analyze.ts         # 分析工具封装
```

**Memory 实现要点**：
- Short-term: 当前 listing 生成过程中的上下文
- Long-term: 用户品牌调性、偏好关键词、历史修改倾向（存 Supabase）
- Episodic: "上次用户把标题从 X 改成了 Y" → 学习偏好

---

### Phase 3：RAG 集成（Week 7-9）
**学习目标：向量检索 + Agentic RAG**

**新增功能**：
- 构建平台规则知识库（Amazon Seller Central 文档、品类规则）
- Research Agent 使用 RAG 检索竞品 listing 最佳实践
- Compliance Agent 使用 RAG 检查合规性

**关键实现**：
```
src/lib/
├── rag/
│   ├── vectorStore.ts     # Supabase pgvector 封装
│   ├── embeddings.ts      # 文本 Embedding（OpenAI or Voyage）
│   ├── chunker.ts         # 文档切片
│   └── retriever.ts       # 检索 + 重排序
├── knowledge/
│   ├── ingest.ts          # 知识库导入脚本
│   └── sources/           # 知识源文档（markdown）
│       ├── amazon-rules.md
│       ├── shopify-rules.md
│       └── seo-best-practices.md
└── agents/
    ├── compliance.ts      # 新增：Compliance Agent（RAG 驱动）
    └── research.ts        # 改造：加入 RAG 检索
```

**RAG 架构**：
- 离线：文档 → chunking → embedding → 存入 pgvector
- 在线：Agent 决定何时检索 → 生成 query → 检索 → 评估结果质量 → 可能重新检索（Agentic RAG）

---

### Phase 4：完整多 Agent + LangGraph（Week 10-13）
**学习目标：Multi-Agent 协作 + 状态图管理**

**新增功能**：
- 5 个 Agent 完整协作流程
- LangGraph.js 管理状态图（支持条件分支、循环、并行）
- 多语言本地化（Localizer Agent）
- 实时展示 Agent 工作过程（前端可视化）

**关键实现**：
```
src/lib/
├── graph/
│   ├── listingGraph.ts    # LangGraph 状态图定义
│   ├── nodes.ts           # 各 Agent 作为 graph node
│   ├── edges.ts           # 条件边（如：合规失败 → 重新生成）
│   └── state.ts           # 共享状态类型定义
├── agents/
│   ├── orchestrator.ts    # 改造为 LangGraph 调度
│   ├── research.ts
│   ├── copywriter.ts
│   ├── localizer.ts       # 新增
│   ├── compliance.ts
│   └── seoOptimizer.ts    # 新增
└── ui/
    └── agentVisualizer.ts # Agent 工作流可视化组件
```

**LangGraph 状态图**：
```
START → Research → Copywrite → Localize → Compliance Check
                                              ↓
                                         Pass? ──Yes──→ SEO Optimize → END
                                              ↓
                                         No ──→ Copywrite（修改后重新生成）
```

---

### Phase 5：平台集成 + 发布（Week 14-16）
**学习目标：真实 API 集成 + 生产化**

**新增功能**：
- Amazon SP-API 集成（读取/创建 listing）
- Shopify API 集成
- 一键发布功能
- 用户 Dashboard（listing 管理、历史记录、数据分析）
- 付费订阅（Stripe）

---

## MVP（Phase 1）文件清单 ✅

```
crosslister/
├── package.json                          # Next.js 16 + React 19 + openai SDK + shadcn/ui
├── tsconfig.json                         # TypeScript 5, path alias @/* → ./src/*
├── next.config.ts                        # Next.js 配置
├── postcss.config.mjs                    # Tailwind CSS v4 PostCSS 插件
├── components.json                       # shadcn/ui 配置（new-york 风格）
├── .env.local                            # OPENAI_API_KEY, OPENAI_BASE_URL, AGENT_MODEL
├── CLAUDE.md                             # 项目上下文文档（供 AI 助手理解项目）
├── doc/plan.md                           # 本文件：完整开发计划
├── src/
│   ├── app/
│   │   ├── layout.tsx                    # Root layout + metadata
│   │   ├── page.tsx                      # 单页应用主入口（client component）
│   │   ├── globals.css                   # Tailwind + 主题 CSS 变量 + dark mode
│   │   └── api/agent/generate/route.ts   # POST → SSE stream Agent 步骤
│   ├── components/
│   │   ├── ListingForm.tsx               # 商品输入表单（11 品类 + 5 市场）
│   │   ├── ListingPreview.tsx            # 结果双 Tab 预览（格式化 + Raw JSON）
│   │   ├── AgentThinking.tsx             # Agent 步骤实时可视化
│   │   └── ui/                           # 9 个 shadcn/ui 基础组件
│   ├── lib/
│   │   ├── agents/copywriter.ts          # Copywriter Agent 配置 + System Prompt + 输出解析
│   │   ├── llm/claude.ts                 # ReAct Agent Loop（OpenAI-compatible，provider-agnostic）
│   │   ├── tools/searchKeywords.ts       # search_keywords 工具（Phase 1 模拟数据）
│   │   ├── tools/checkLimits.ts          # check_listing_limits 工具（真实校验逻辑）
│   │   └── utils.ts                      # cn() 工具函数
│   └── types/
│       ├── listing.ts                    # ProductInput, GeneratedListing, ListingResult, AgentStep
│       └── agent.ts                      # ToolDefinition, AgentConfig, ToolHandler
└── README.md
```

---

## 竞争壁垒分析

| 竞品 | 弱点 | CrossLister 的差异化 |
|------|------|---------------------|
| Helium 10 ($39-279/月) | 功能臃肿，学习曲线陡，不是 Agent 模式 | Agent 驱动，输入商品→输出完整 listing |
| Jungle Scout ($49-399/月) | Amazon 单平台，无多语言 | 多平台 + 多语言原生支持 |
| CopyMonkey | 只做文案，无调研/合规/SEO | 全流程 Agent 协作 |
| ChatGPT/Claude 直接用 | 无结构化输出，无平台规则，无记忆 | 结构化 listing + RAG 合规 + Memory 偏好 |

---

## 变现路径

- **免费层**：每月 5 个 listing 生成
- **Pro $19/月**：无限生成 + Memory + 多语言
- **Business $49/月**：API 集成 + 团队协作 + 数据分析

目标：6 个月内达到 $2K MRR（~100 个付费用户）

---

## Phase 1 MVP 完成清单

- [x] Next.js 16 项目骨架 + Tailwind v4 + shadcn/ui 组件库
- [x] 商品信息输入表单（标题、描述、品类、目标市场、可选特性/价格区间）
- [x] Copywriter Agent（自建 ReAct Loop + OpenAI-compatible API + provider-agnostic 工具层）
- [x] Tool: `search_keywords` — 关键词调研（Phase 1 模拟数据，Phase 2 接真实 API）
- [x] Tool: `check_listing_limits` — 多平台字符/格式/违禁词合规校验 + 质量评分
- [x] 生成结果双 Tab 预览（格式化展示 + Raw JSON）
- [x] Agent 思考过程 SSE 实时推送 + 前端逐步可视化
- [x] 多平台支持：Amazon US/UK/DE/JP + Shopify（校验规则各异）
