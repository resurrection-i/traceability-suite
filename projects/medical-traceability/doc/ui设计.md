## 一、设计原则的深化与补充

### 1. 色彩系统扩展（完整的 Token 体系）

你定义的配色很好，建议补充**语义化变量**，确保前后端一致：

css

复制

```css
/* tailwind.config.ts 扩展 */
colors: {
  medical: {
    50: '#f0f9ff',   /* 极浅背景 */
    100: '#e0f2fe',  /* 选中态 */
    500: '#0ea5e9',  /* 主按钮 */
    600: '#0284c7',  /* 悬停态 */
    700: '#0369a1',  /* 按下态 */
  },
  status: {
    success: '#059669',  /* emerald-600 */
    warning: '#d97706',  /* amber-600 */
    danger: '#e11d48',   /* rose-600 */
    neutral: '#64748b',  /* slate-500 */
  }
}
```

**补充规则：**

- **禁用态**：`bg-slate-100 text-slate-400 cursor-not-allowed`（不要只变灰，要降低饱和度）
- **悬停反馈**：所有可点击元素必须有 `transition-colors duration-200`

------

### 2. 字体系统的精确规格

css

复制

```css
/* 建议的字阶（Type Scale） */
text-xs:   12px / 16px  /* 标签、时间戳 */
text-sm:   14px / 20px  /* 次要信息 */
text-base: 16px / 24px  /* 正文 */
text-lg:   18px / 28px  /* 小标题 */
text-xl:   20px / 30px  /* 卡片标题 */
text-2xl:  24px / 32px  /* 页面标题 */
```

**关键细节：**

- 数字用等宽字体（`font-mono`），避免宽度跳动（如倒计时 `02:59`）
- 中文标题适当加宽字间距 `tracking-wide`

------

## 二、页面布局的精细化补充

### 1. 医生端：分栏式工作台（补充响应式规则）

plain

复制

```plain
桌面端（≥1280px）：sidebar 240px + main 自适应 + drawer 480px
平板端（768-1279px）：sidebar 收缩为图标栏 64px
移动端（<768px）：sidebar 变为底部 Tab 栏
```

**表格设计的具体规范：**

表格

复制

| 元素   | 规格                                                         |
| :----- | :----------------------------------------------------------- |
| 表头   | `text-xs font-medium text-slate-500 uppercase tracking-wider` |
| 行高   | `h-16`（64px），不要紧凑排列                                 |
| 斑马纹 | 不用，用 `hover:bg-slate-50` 区分                            |
| 空状态 | 插图 + "暂无数据" + 操作引导按钮                             |

**Drawer 抽屉的层级规范：**

plain

复制

```plain
z-index 层级：
- 底层页面：z-0
- 遮罩层：z-40 (bg-slate-900/20 backdrop-blur-sm)
- Drawer：z-50
- Toast 通知：z-60（最高）
```

------

### 2. 患者端：卡片墙（补充动效规格）

**卡片悬停效果（关键微交互）：**

css

复制

```css
/* 默认 */
.card {
  @apply transform transition-all duration-300 ease-out;
  @apply border border-slate-200 bg-white rounded-xl;
}

/* 悬停 */
.card:hover {
  @apply -translate-y-1 border-medical-200 shadow-md;
  /* 不要 shadow-xl，要克制 */
}
```

**Timeline 时间线的具体设计：**

plain

复制

```plain
[医生头像] ──── 张医生（北京协和） ──── 2小时前
    │           申请查看 [心电图报告]
    │           ─────────────────────────
    │           [  同意授权  ] [  拒绝  ]
    │           授权时长：[●──────○] 2小时
    │
    ▼
[你的操作] ──── 您已授权 ──── 剩余 1小时58分
```

------

## 三、微交互的完整规格

### 1. 骨架屏（Skeleton）的精确参数

jsx

复制

```jsx
// 不要简单的 animate-pulse，要"波浪式"扫过
<div className="skeleton bg-slate-200 rounded-lg relative overflow-hidden">
  <div className="absolute inset-0 -translate-x-full animate-shimmer 
    bg-gradient-to-r from-transparent via-white/20 to-transparent" />
</div>

// tailwind.config.ts 自定义动画
animation: {
  shimmer: 'shimmer 2s infinite',
},
keyframes: {
  shimmer: {
    '100%': { transform: 'translateX(100%)' },
  },
}
```

### 2. 敏感数据模糊的交互细节

**三态设计：**

plain

复制

```plain
[模糊态] → [点击解密] → [解密中] → [明文态]

1. 模糊态：filter blur-md select-none cursor-pointer
2. 解密中：显示进度条 + "正在本地解密..."（强调 E2EE）
3. 明文态：filter blur-0 transition-all duration-500
```

**关键文案：**

> "数据在您的设备上解密，服务器无法读取"

### 3. 哈希的优雅展示

jsx

复制

```jsx
// 组件：HashDisplay
<div className="inline-flex items-center gap-2 
  px-2 py-1 bg-slate-100 rounded text-xs font-mono text-slate-600">
  <span className="w-2 h-2 rounded-full bg-emerald-500" /> {/* 链上确认指示 */}
  0x71c7...9a3f
  <button onClick={copy} className="hover:text-medical-600">
    <CopyIcon className="w-3 h-3" />
  </button>
  <button onClick={viewOnExplorer} className="hover:text-medical-600">
    <ExternalLinkIcon className="w-3 h-3" />
  </button>
</div>
```

------

## 四、完整的 Vibe Coding 指令模板

我为你准备了三个场景的详细 Prompt，可以直接使用：

### 场景 A：患者授权控制台（你已有的，我优化版）

Markdown

复制

代码预览

```markdown
【角色】你是一位资深医疗 SaaS 产品设计师，擅长克制、专业的 B2C 界面设计。

【任务】设计"患者授权管理"页面，核心功能是查看和管理谁访问了我的病历。

【设计规范 - 严格执行】
1. 色彩系统：
   - 背景：bg-slate-50
   - 卡片：bg-white border border-slate-200 rounded-xl shadow-sm
   - 主文本：text-slate-900 font-medium
   - 次要文本：text-slate-500 text-sm
   - 成功：text-emerald-600 bg-emerald-50（用于已授权）
   - 警告：text-amber-600 bg-amber-50（用于待处理）
   - 危险：text-rose-600（用于撤销按钮）

2. 布局结构：
   - 顶部：统计卡片（3列网格，gap-6）
     * "保护中病历"：大数字 + 图标 + 环比变化
     * "活跃授权"：大数字 + 绿色脉冲点
     * "待处理申请"：大数字 + 红色提醒点（如果有）
   
   - 中部：待处理区域（可折叠，默认展开如果有数据）
     * 每个申请项：医生头像占位符（w-10 h-10 rounded-full bg-slate-200）
       + 医生姓名/医院 + 申请时间 + 申请查看的病历名称
       + 操作区：时长选择（下拉：2小时/1天/7天/永久）+ 同意按钮（主色）+ 拒绝按钮（幽灵按钮）
   
   - 底部：已授权列表（按时间倒序）
     * 每行：医生信息 + 授权范围（标签组）+ 过期倒计时（等宽字体）+ 撤销按钮
     * 空状态：插图 + "暂无授权记录" + 引导去病历库

3. 交互细节：
   - 所有按钮有 loading 状态（防止重复提交）
   - 授权/撤销操作后 Toast 提示（右上角滑入）
   - 倒计时实时更新（useEffect + setInterval）

4. 技术栈：React + Tailwind CSS + Lucide Icons（禁止使用 emoji）

【输出要求】
- 提供完整的 JSX 代码（单文件）
- 包含模拟数据（mock data）
- 关键交互有注释说明
```

------

### 场景 B：医生工作台（新增）

Markdown

复制

代码预览

```markdown
【角色】你是一位专注于医疗效率工具的产品设计师，熟悉医生工作流程。

【任务】设计"医生病历调阅工作台"，核心功能是搜索患者、申请授权、查看病历。

【设计规范】
1. 布局：左侧固定侧边栏（w-60）+ 右侧主内容区（flex-1）
   - 侧边栏：Logo + 导航（患者库/我的上传/授权记录/设置）+ 用户信息（底部）
   - 主内容：顶部搜索栏 + 数据表格

2. 表格规格：
   - 列：患者姓名 | 最近就诊 | 记录数 | 授权状态 | 操作
   - 状态 Badge：
     * 已授权：绿点 + "可访问" + 剩余时间
     * 待申请：灰点 + "需申请"
     * 已过期：橙点 + "已过期"
   - 操作列：... 更多按钮（下拉菜单：查看病历/申请授权/下载/分享）

3. 关键交互：
   - 搜索：支持按姓名/地址搜索，实时联想（debounce 300ms）
   - Drawer：点击行打开右侧抽屉（w-96）
     * 顶部：患者基本信息 + 关闭按钮
     * 中部：病历列表（可折叠手风琴）
     * 底部：操作区（申请授权按钮/解密查看按钮）

4. 空状态与加载：
   - 首次加载：骨架屏（3行）
   - 搜索无结果：插图 + "未找到患者" + "尝试用钱包地址搜索"
   - 无授权点击病历：提示层 "您暂无权限查看，请先申请授权"

【技术栈】React + Tailwind + shadcn/ui 组件（Table/Skeleton/Drawer/DropdownMenu）
```

------

### 场景 C：病历详情页（解密动效展示）

Markdown

复制

代码预览

```markdown
【角色】你是一位注重隐私体验的产品设计师，擅长通过动效传达安全感。

【任务】设计"加密病历详情页"，核心亮点是展示端到端解密过程。

【设计规范】
1. 整体：深色遮罩层（模拟隐私模式）+ 中央白色卡片（max-w-2xl）

2. 三态动效：
   
   【状态1：加密态】（默认）
   - 诊断内容区域：filter blur-md bg-slate-100 h-32 rounded-lg
   - 中央按钮：🔒 图标 + "点击本地解密" + 小字"数据仅在您的设备上解密"
   
   【状态2：解密中】（点击后）
   - 显示进度条（indeterminate progress）
   - 文字："正在验证链上权限..." → "获取加密密钥..." → "本地解密中..."
   - 每个步骤有对勾动画（Framer Motion）
   
   【状态3：明文态】（完成）
   - 模糊度从 12px 过渡到 0，持续 500ms
   - 内容淡入（opacity 0→1）
   - 顶部显示绿色验证条："✓ 数据完整性校验通过 | 签名医生：张医生 | 时间：2026-02-28"

3. 元数据展示（解密后显示）：
   - 用 Definition List 形式（dl/dt/dd）展示：
     * 病历编号：0x71c7...9a3f [复制] [链上查看]
     * 存证时间：2026-02-28 14:30:25
     * 主治医生：张医生（北京协和）
     * 数据哈希：QmXoyp... [验证]

4. 安全提示：
   - 底部固定条："⚠️ 请勿截图分享，当前页面包含敏感医疗数据"

【技术栈】React + Tailwind + Framer Motion（动画）
```

------

## 五、补充：响应式断点与可访问性

### 响应式断点

css

复制

```css
/* 移动端优先 */
sm: 640px   /* 大手机 */
md: 768px   /* 平板 */
lg: 1024px  /* 小桌面 */
xl: 1280px  /* 标准桌面 */
2xl: 1536px /* 大桌面 */
```

### 可访问性（A11y）必做项

表格

复制

| 项目        | 实现                                                     |
| :---------- | :------------------------------------------------------- |
| 颜色对比度  | 所有文本对比度 ≥ 4.5:1（用 WebAIM 工具检查）             |
| 焦点状态    | `focus:ring-2 focus:ring-medical-500 focus:outline-none` |
| 减少动效    | `prefers-reduced-motion` 媒体查询支持                    |
| 语义化 HTML | 正确使用 `<nav>` `<main>` `<article>` `<time>`           |