# birdstesting.com — Pillar / Cluster 架构（2026-12）

> 状态：**规划稿，未改站、未发布、未进 sitemap**。
> 对应审计：`docs/content-audit-2026-12.md`。
> 排序口径：商业阻断度 × 内容缺口 × 证据可得性 ÷ 补起来的工作量；**没有关键词工具，不假设搜索量，不报排名**。

## 1. 一句话架构

**3 根需求柱 + 18 个簇：**

- **P3 鸽病与病原检测**（先做）
- **P2 赛鸽性能基因组**（第二）
- **P1 鸟类性别与身份检测**（第三，主要是收口）

第 4 个 **Avian PCR Workflow / Lab Quality** 是支撑柱，等前三根稳定、拿到真实验证数据后再开。

## 2. 词位归属（先定 owner，避免抢词）

| 查询意图 | 唯一 owner | 不允许新建/抢词 |
|---|---|---|
| bird DNA test（泛） | `/` 首页 | 不再新建“Bird DNA Test”总站页 |
| avian DNA testing services | `/bird-gender-test-2/`（P1 pillar） | 不让 `/birds-gender-dna-pcr-test-service/` 再抢同一词 |
| bird gender test / bird sexing | P1 pillar + `/bird-gender-test-kit-pcr-test-48t-96t/`（产品词） | 不再新增“how to sex a bird”总页 |
| parrot DNA test | `/how-to-dna-test-a-parrot/` | 不新建“parrot DNA testing”第二页 |
| bird DNA certificate | `/what-is-a-bird-dna-certificate-and-why-it-matters/` + 证书产品页 | 不新建“certificate guide”第二页 |
| bird DNA test cost | `/how-much-does-a-bird-dna-test-cost-complete-price-breakdown-guide/` | `cheap` 页合并/改写，不能双 owner |
| racing pigeon performance DNA test | `/racing-pigeon-flying-ability-dna-test/`（P2 pillar） | 不再新建“racing pigeon DNA test”总页 |
| DRD4 / CRY1 / LDHA / MSTN / F-KER | 各自现有文章 | 不新建同名单基因页 |
| pigeon DNA testing | `/pigeon-dna-testing/`（P3 pillar） | 不新建“pigeon health”第二根柱 |
| pigeon circovirus / PiCV | 产品页（商业）+ 幼鸽病簇（信息） | 不再新建第三个 PiCV 页 |
| pigeon respiratory / neurological | P3 呼吸/神经簇 | 不按病原拆成 5 篇 |
| PBFDV | PBFDV 产品页 + P3 跨物种簇 | 不新建“PBFDV 百科” |
| avian PCR workflow | 支撑柱（未来） | 不塞进 P3 抢疾病词 |

## 3. 三根柱与 18 个簇

### P1 — 鸟类性别与身份检测

**Pillar：`/bird-gender-test-2/`**（现有 939 词 → 2,200–2,500）
**H1：** `Avian DNA Testing Services: Sexing, Identity, and What the Result Proves`
**角色：** 性别/证书/物种/样本/成本的总入口；不承担赛鸽性能与鸽病。
**CTA：** 现有 contact / service inquiry，不新增交易承诺。

| # | Cluster | URL | 现有 | 目标词 | 主要产品链接 | 角度 |
|---|---|---|---:|---:|---|---|
| 1 | 物种兼容性 | `/birds-compatible-with-the-avian-gender-test/` | 325 | 1,200 | 性别 kit / 服务 | 哪些物种真有验证、哪些只是“以为可以”；Kit I/II 差异要对应真实 SKU |
| 2 | 鹦鹉 DNA 性别 | `/how-to-dna-test-a-parrot/` | 1,878 | 1,500 | 性别 kit | 采样、幼鸟、常见失败；吸收 `use-the-parrot...` |
| 3 | 样本采集/家庭采样/寄送 | `/how-to-dna-test-birds-at-home/` | 1,348 | 1,300 | 服务 / kit | 在家采样，不是在家建 PCR 实验室；保存、污染、寄送/许可、失败重采 |
| 4 | 证书与身份 | `/what-is-a-bird-dna-certificate-and-why-it-matters/` | 1,696 | 1,500 | 证书产品 | 证书证明什么/不证明什么；QR/样本 ID；案例改 illustrative |
| 5 | 成本与周期 | `/how-much-does-a-bird-dna-test-cost-complete-price-breakdown-guide/` | 1,303 | 1,200 | 服务 / kit / 证书 | 服务价 vs kit 价 vs 证书价；日期/来源；吸收 `cheap` |
| 6 | 准确率与验证 | `/bird-dna-test-accuracy-validation/` | 新 | 1,000 | 全产品 | 99.9% 的定义、样本接受标准、复测、LoD；等业主数据 |
| 7 | 如何判断性别（legacy） | `/how-to-tell-the-gender-of-a-bird%ef%bc%9f/` | 1,308 | 1,200 | 性别 kit / 服务 | **作为支撑页**并入 pillar 章节，不新增独立核心簇；吸收 `a-bird-that-needs...` |

> P1 的核心簇按 **6 个** 计；`/how-to-tell-the-gender-of-a-bird.../` 是 legacy 支撑页，不计入 18 个新/升级簇。`Myna` 页保留为物种案例，不再扩写为独立核心簇。

### P2 — 赛鸽性能基因组

**Pillar：`/racing-pigeon-flying-ability-dna-test/`**（现有 555 词 → 2,200–2,800）
**H1：** 保留现有产品 H1，但副标题改成 `8 loci, evidence grades, and breeding decisions`
**角色：** 8 位点 panel 的产品页 + 方法/证据/限制/育种决策；不是“冠军预测”。
**CTA：** 现有询盘/采样流程。

| # | Cluster | URL | 现有 | 目标词 | 产品链接 | 角度 |
|---|---|---|---:|---:|---|---|
| 1 | DRD4 | `/drd4-7r-gene-in-racing-pigeons/` | 1,371 | 1,300 | 性能 panel | 行为/归巢动机；证据有限；不要写“决定” |
| 2 | CRY1 | `/the-cry1-gene-in-racing-pigeons-how-it-shapes-navigation-and-performance/` | 1,397 | 1,300 | 性能 panel | 导航候选基因；删未填引用；单研究局限 |
| 3 | LDHA | `/the-ldha-gene-in-racing-pigeons-the-role-in-performance/` | 1,602 | 1,300 | 性能 panel | 2022 前瞻研究未发现差异；Evidence: weak |
| 4 | MSTN | `/the-mstn-gene-in-racing-pigeons/` | 1,384 | 1,300 | 性能 panel | 肌肉抑制素；预测措辞必须降级 |
| 5 | F-KER | `/the-f-ker-gene-in-racing-pigeons/` | 1,248 | 1,300 | 性能 panel | 羽毛角蛋白；研究有信号但样本有限 |
| 6 | 育种决策框架 | `/racing-pigeon-dna-breeding-decisions/` | 新 | 1,200 | 性能 panel | 多基因怎么用；配对/淘汰/引种；不保证成绩 |

**证据分级表（柱内必须出现）：**

| 基因 | 现有证据强度 | 可以怎么写 | 不可以怎么写 |
|---|---|---|---|
| DRD4 | 有限（前瞻研究有 P=0.027 信号） | “与归巢/行为倾向相关，样本有限” | “决定归巢能力” |
| CRY1 | 候选（单篇关联研究） | “导航候选基因，需更多独立验证” | “直接决定导航精度” |
| LDHA | **弱/未复现**（2022 研究未发现差异） | “早期研究提出，但前瞻研究未支持” | “耐力决定因子” |
| MSTN | **弱/未复现**（2022 研究未发现差异） | “机制假设，证据不足” | “可科学预测爆发力/距离” |
| F-KER | 有限（前瞻研究 P=0.018 信号） | “与羽毛/名次相关，需更大样本” | “保证速度/耐力” |

### P3 — 鸽病与病原检测

**Pillar：`/pigeon-dna-testing/`**（现有 139 词 → 2,200–2,600）
**H1：** `Pigeon DNA and Pathogen Testing: What to Test, When, and What the Result Means`
**角色：** 问题感知层（幼鸽病/呼吸/口腔/系统性）→ 检测选择 → 产品。
**CTA：** “Send case history / request a testing plan”（现有 contact 页），不承诺诊断。

| # | Cluster | URL | 现有 | 目标词 | 主要产品链接 | 角度 |
|---|---|---|---:|---:|---|---|
| 1 | 幼鸽病 | `/pigeon-dna-testing/young-bird-disease/` | 新 | 1,300 | PiCV, PiADV | YPDS/免疫抑制；先测什么、pooling 风险 |
| 2 | 呼吸/神经 | `/pigeon-dna-testing/respiratory-neurological/` | 新 | 1,300 | PPMV-1, Avian Influenza | 需申报/快速传播优先；神经症状鉴别 |
| 3 | 口腔病变 | `/pigeon-dna-testing/oral-lesions/` | 新 | 1,300 | PiPV, PiTG, PiCA | 白斑/干酪物；按病变采样 |
| 4 | 系统/人畜共患 | `/pigeon-dna-testing/systemic-zoonotic/` | 新 | 1,300 | PiHV, Cps, Salmonella | 公共卫生；鸽舍管理；阳性解释 |
| 5 | 检测程序设计 | `/pigeon-dna-testing/testing-program/` | 新 | 1,200 | 提取 + 多 kit | 基线/隔离/赛季/暴发；pooling/复测 |
| 6 | PBFDV 与跨物种 | `/pigeon-dna-testing/pbfdv-cross-species/` | 新 | 1,000 | PBFDV kit | 鹦鹉→鸽子？不要暗示跨物种可随意使用 |

> P3 的柱与 6 簇是本期唯一需要**新写**的主体；其余两根柱主要升级现有页。

### 产品接线（17 个 SKU 全覆盖）

| 产品页 | 挂到哪个簇 | 需要的编辑块 |
|---|---|---|
| `seno-bird-gender-testing-services...` | P1 物种/样本/成本 | 服务范围、样本失败/重采、周期 |
| `bird-gender-test-kit-pcr-test-48t-96t` | P1 物种/鹦鹉/准确率 | 适用物种、kit 内容、结果解释 |
| `bird-dna-certificate...` | P1 证书 | 证书字段、验证入口、不能证明什么 |
| `racing-pigeon-flying-ability-dna-test` | P2 pillar | 8 位点定义、证据分级、育种决策 |
| `pigeon-circovirus-picv...` | P3 幼鸽病 | 何时用、样本、阳性解释 |
| `pigeon-adenovirus-piadv...` | P3 幼鸽病 | 同上 |
| `pigeon-paramyxovirus...` | P3 呼吸/神经 | 需申报提示、样本、复测 |
| `avian-influenza-test-kit` | P3 呼吸/神经 | H1N1 范围、RUO、阳性处置 |
| `pigeon-pox-virus-pipv...` | P3 口腔 | 病变采样、鉴别 |
| `pigeon-trichomonas-gallinae...` | P3 口腔 | 口腔拭子/培养关系 |
| `pigeon-c-albicans...` | P3 口腔 | 真菌/细菌鉴别 |
| `pigeon-herpesvirus-pihv...` | P3 系统 | 呼吸道/系统症状、样本 |
| `cps-bird-dna-test-kit` | P3 系统/人畜共患 | 公共卫生、RUO |
| `salmonella-ung...` | P3 系统/人畜共患 | 环境/粪便样本、意义 |
| `pbfdv-kit` | P3 PBFDV | 鹦鹉物种、样本、阳性解释 |
| `birds-genomic-dna-rapid-extraction...` | P3 检测程序 / P4 | 提取质量、抑制剂、对照 |
| `total-dna-rna-extraction...` | P3 检测程序 / P4 | DNA/RNA 选择、提取流程 |

> 11 个病原 kit 每个至少被一个疾病簇链接；2 个提取 kit 优先挂“检测程序设计”，不硬塞进疾病簇。


## 4. 内链图（构建后应能机械验收）

```text
Home
 ├─ /bird-gender-test-2/ (P1)
 │   ├─ species / parrot / sample / certificate / cost / accuracy
 │   └─ product: gender kit, service, certificate
 ├─ /racing-pigeon-flying-ability-dna-test/ (P2)
 │   ├─ DRD4 / CRY1 / LDHA / MSTN / F-KER / breeding decisions
 │   └─ product: performance panel
 ├─ /pigeon-dna-testing/ (P3)
 │   ├─ young-bird / respiratory-neurological / oral / systemic / testing-program / PBFDV
 │   └─ products: 11 pathogen kits + extraction
 └─ /bird-dna-testing-kits-for-sale/ (commercial catalog)
```

**规则：**
1. 每个 cluster 正文至少 **3 条** 内链：上级 pillar + 2 个产品/兄弟簇。
2. 每个产品页至少 **2 条** 编辑内链：来自 2 个不同 cluster；产品页回链到对应 cluster，不只回归档。
3. 每个 pillar 至少 **3 条非本簇入链**：首页/导航、产品页、另一个 pillar。
4. 不在文末堆“相关链接”列表；链接放在“什么时候用这个测试”“结果说明什么”的上下文中。
5. Blog 索引按主题分块（性别 / 性能 / 鸽病 / 证书·成本），公司新闻单独区，不混排。

**目标（发布后）：**
- 17/17 产品页 ≥2 条文章内链（当前 0）。
- 11/11 病原 kit 至少 1 个疾病簇入口（当前 0）。
- 3 个 pillar 均 ≥3 条非本簇入链。
- 0 个孤岛内容页。

## 5. Pillar 页面 brief

### 5.1 P3 鸽病柱（最重要）

**Quick Answer（首屏 2 句）：**
> Test the syndrome, not the catalogue. A sick pigeon needs a tiered plan — first the notifiable and rapidly spreading agents, then the tests selected by lesions, age and history. A PCR result is evidence, not a diagnosis.

**结构：**
1. `What a pigeon DNA test can and cannot tell you`
2. `Three situations: healthy loft, sick bird, pre-sale/quarantine`
3. `Syndrome → first-line tests → sample → next action`（表）
4. `Sample types and timing`（口咽/泄殖腔/血/组织；pooling）
5. `PCR vs serology vs culture`（表：能回答什么/不能回答什么）
6. `What positive, negative and suspect mean`（对照/Ct/复测）
7. `The 11 kits: selection matrix`（产品链接）
8. `Notifiable disease and biosafety`（PPMV-1/禽流感；联系兽医/主管机构）
9. `## In our view`
10. `References`

**必须有的表：**
- 症状/场景 × 第一线检测 × 样本 × 为什么 × 产品。
- 结果解释表：positive / suspect / negative / invalid；对应动作。
- 适用/不适用表：PCR 不能替代什么。

**立场块示例（70–90 词）：**
> ## In our view
> A loft does not need a ten-pathogen panel every time a bird looks unwell. It needs a tiered decision: rule out the notifiable and rapidly spreading agents first, then let lesions, age and history choose the next two or three tests. The expensive mistake is not the test you skipped; it is the week lost before the right sample reached the lab. This is an editorial position, not a diagnosis protocol.

**模拟：** 用审计文档 §7.1 的 240 羽/9 症状/2 死亡推演；标注 illustrative。

**证据：** PiCV/YPDS、PPMV-1 综述；kit 的 LoD/灵敏度待业主数据，不编。

### 5.2 P2 性能柱

**Quick Answer：**
> An 8-locus profile can describe genotype; it cannot promise a race result. Use it as a tie-breaker in breeding and purchase decisions — after race record, health and pedigree — and ask for the raw calls, assay and reference population.

**结构：**
1. `What the panel tests`（8 位点，真实定义）
2. `Evidence grade by gene`（强/有限/弱；来源）
3. `Genotype tables`（每基因：基因型/机制/证据/育种含义）
4. `How to use the report`（配对、引种、淘汰；不保证）
5. `What the report cannot tell you`（环境、训练、健康、样本）
6. `Sampling and turnaround`
7. `## In our view`
8. `References`

**立场块示例：**
> ## In our view
> A genotype report is a tie-breaker, not a price tag. If a seller uses an 8-locus profile to justify a five-figure premium, ask for the raw calls, the assay, the reference population and the race record. The profile can tell you what to investigate; it cannot tell you what the bird will do.

**证据边界：** 2022 前瞻研究对 LDHA/MSTN 未发现差异；不得写成“预测”。DRD4/F-KER 只有有限信号，CRY1 需独立复现。

### 5.3 P1 性别柱

**Quick Answer：**
> DNA sexing is mature, but “99.9%” is not a universal property of a kit. The result depends on species, sample quality, primers and validation. Choose a lab by its sample acceptance rules, failure/re-draw policy and certificate traceability — not by the largest accuracy number.

**结构：**
1. `Sexing vs identity vs health: three different tests`
2. `Species coverage`（验证/未验证/不适用）
3. `Sample types and collection`（羽毛/血卡/拭子）
4. `How PCR sexing works`（CHD-Z/CHD-W；不是“看颜色”）
5. `What the certificate proves`（身份，不是健康/血统质量）
6. `Cost and turnaround`（服务/kit/证书分开）
7. `Accuracy and validation`（定义、边界、失败率）
8. `## In our view`
9. `References`

**立场块示例：**
> ## In our view
> A bird DNA certificate proves identity; it does not prove health, breed quality or racing value. Breeders should ask what sample ID, loci, method and verification entry the certificate carries — and what happens when a sample fails. A cheaper test with a clear re-draw policy is often the better buy than a premium test with no stated acceptance criteria.

**合并规则：**
- `a-bird-that-needs...` 与 `how-to-tell...` 同题 → 保留一个 owner，另一个 301/合并。
- `cheap` 与 cost 同题 → 合并或改成“低价检测红旗”，二选一。
- `use-the-parrot...` 并入 parrot cluster 的 FAQ 段。
- `Myna` 保留为物种案例，链回 species cluster；不再独立扩写。

## 6. 每页统一写作契约

按 `deep-research-writer` / `content-cluster-upgrade`：

1. **Quick Answer**：1–2 句，先给结论。
2. **定义/边界**：这个测试是什么、不是什么。
3. **≥1 张决策表**：条件 → 含义 → 动作；不是装饰表格。
4. **证据分级**：FACT / DATA / INFERENCE / OPINION 不混写；每个关键数字有来源或 `[[ ]]`。
5. **`## In our view`**：70–120 词；推荐 + 理由 + 例外；不能是“很重要/要考虑”的空话。
6. **Limits**：测不到什么、样本失败、阳性不等于病。
7. **Scenario**（可选，最多 1 个）：`Illustrative scenario, not a customer case.`；不得写 `we tested` / `our customer`。
8. **References**：编号 + 发布方 + 可点击 URL + 日期；没有来源就写“未找到公开验证数据”。
9. **内链**：3 条上下文链接；不做文末链接墙。
10. **差异化**：每篇开头/结尾必须能回答“为什么读这篇，而不是 SERP 前 3 名”；原创分析/结论/建议/框架合计目标 ≥50%，不是同义词改写。
11. **CTA**：对应真实产品/询盘；不虚构价格、库存、认证。

## 7. 元数据与 URL 规则

- **Title ≤60 字符**（含品牌后缀预算；当前站点已有 60 字符 gate）。
- **Description**：拉丁 140–155 字符；CJK 40–90 字；俄语 18–28 词；不挂统一尾巴。
- **H1 唯一**；正文不再写 `#`。
- **URL**：新簇用小写、连字符、无年份；优先挂在现有 pillar 下；不新建与现有页同义的 URL。
- **Canonical**：自指；合并页 301 到 owner；noindex 仅用于未发布/工具页，不用于“避免抢词”。
- **Schema**：Article/FAQPage 只在可见内容一致时输出；Product 只有真实 SKU/价格/offer 才输出；不用 schema 补页面看不到的承诺。
- **日期**：只写真实发布日期/复核日期；没有就写 `Reviewed [[date]]`，不要全站同一天。

## 8. 发布节奏与翻译

1. **先英文**：P3 柱 + 3 簇 → 验收 → P2 柱 + 6 章 → P1 柱 + 4 簇。
2. **新页先 draft/noindex**：至少 4 个簇互相链接后再放 index；不要一次 push 18 个新 URL。
3. **翻译**：只翻译已通过审稿的 pillar + 商业簇；优先 DE/FR/ES/PT/RU 中实际有询盘/物流能力的 2–3 个；公司新闻不翻译成 10 份。
4. **每批验收**：构建、H1、title/desc、内链 0 断、产品页 ≥2 入链、无 `[[ ]]`/TODO、无 `utm_source=chatgpt`、引用可点。

## 9. 不要做清单

- 不做 11 个“一个病原一页”的百科。
- 不新建第二根“bird DNA test”总柱。
- 不把公司新闻当内容柱，不继续批量翻译新闻。
- 不在没有 LoD/验证数据时写“validated / 99.9% / 300+ species / 500 samples/day”。
- 不把“基因型”写成“比赛成绩预测”。
- 不把证书写成“健康证书/血统保证”。
- 不用 `we tested` / `our customers` / `real cases`，除非有授权证据。
- 不为了词数给每页加同一段 FAQ/免责声明。
- 不用同义词改写现有文章冒充新簇。

## 10. 交付状态

- 本文是**规划**，未新增/修改任何站点正文、图片、链接或 URL。
- 下一步如获批准：先做 Wave 0 的 P0 修复；再按 P3 → P2 → P1 进入 draft，不直接发布。
- 需要业主先提供：kit 验证数据、价格/周期、认证范围、作者/审核人、案例授权（见审计文档 §8）。
