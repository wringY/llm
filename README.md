# 🧠 LLM 大模型原理可视化演示

> 参考 Claude / DeepSeek 架构，通过交互式动画和真实算法演示大语言模型的核心原理

## 🎯 项目简介

本项目是一个**可运行的教育演示项目**，涵盖大语言模型从输入到输出的完整流程：

- ✅ 所有核心算法均为**数学正确的实现**（NumPy 真实计算，非假数据）
- ✅ 丰富的**交互式可视化**：注意力热图、BPE 动画、MoE 路由图、概率分布图
- ✅ **流式生成演示**：实时逐 token 显示，配合采样参数调节
- ✅ 参考 **Claude（Dense GQA）** 和 **DeepSeek（MoE + MLA）** 架构设计

## 📚 章节内容

| # | 章节 | 内容 |
|---|------|------|
| 01 | 架构总览 | Claude vs DeepSeek 架构对比，完整 Pipeline 流程图 |
| 02 | 分词器 | BPE 算法动画，交互式分词演示 |
| 03 | 嵌入层 | 词向量空间可视化，RoPE 位置编码演示 |
| 04 | 注意力机制 | 分步计算动画，注意力热图，MHA/GQA/MQA 对比 |
| 05 | Transformer Block | Pre-norm 结构图，SwiGLU 激活函数，残差连接 |
| 06 | 混合专家 MoE | TopK 路由动画，专家负载分布，稀疏激活效率对比 |
| 07 | KV Cache | 有无 Cache 的计算量对比，内存占用计算 |
| 08 | 推理与采样 | 自回归生成（SSE 流式），Temperature/Top-p/Top-k 可视化 |
| 09 | RLHF 对齐 | SFT→RM→PPO 流程，DPO 对比，对齐前后效果对比 |

## 🚀 快速启动

### 前置要求
- Python 3.9+
- Node.js 18+
- npm 或 pnpm

### 一键启动

```bash
cd llm-demo
chmod +x start.sh
./start.sh
```

然后打开浏览器访问 **http://localhost:5177**

### 手动启动

**后端：**
```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

**前端：**
```bash
cd frontend
npm install
npm run dev
```

## 🏗️ 技术架构

```
llm-demo/
├── backend/                    # FastAPI 后端
│   ├── main.py                 # API 路由
│   └── modules/
│       ├── tokenizer.py        # BPE 分词（真实实现）
│       ├── attention.py        # Self-Attention（NumPy）
│       ├── moe.py              # MoE 路由（NumPy）
│       └── inference.py        # 采样策略 + 流式生成
└── frontend/                   # React 前端
    └── src/
        ├── chapters/           # 9 个章节组件
        └── components/         # 布局组件
```

## 🔌 API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/tokenize` | POST | BPE 分词，返回 token + ID + 颜色 |
| `/tokenize/bpe-demo` | GET | BPE 合并步骤演示 |
| `/attention` | POST | 计算注意力权重矩阵（NumPy 真实计算） |
| `/attention/steps` | POST | 分步骤注意力计算数据 |
| `/moe` | POST | MoE TopK 路由分配 |
| `/moe/vs-dense` | GET | MoE vs Dense 计算效率对比 |
| `/generate` | GET (SSE) | 流式生成，支持 temperature/top-k/top-p |
| `/sampling-demo` | POST | 采样参数实时演示 |

## 📐 核心概念说明

### Mock 策略
- **分词器**：实现了真实 BPE 合并算法（小规模词表演示）
- **Embedding**：随机向量，但展示真实维度和 RoPE 计算
- **Attention**：NumPy 计算真实 `softmax(QK^T/√d)V`
- **MoE**：真实 TopK 路由分数计算（随机权重）
- **推理**：真实采样算法（Temperature/Top-p/Top-k），使用小词表模拟生成

所有**数学计算都是正确的**；Mock 仅在于没有使用真实训练权重。

## 📖 参考资料

- [Attention Is All You Need](https://arxiv.org/abs/1706.03762)
- [DeepSeek-V2: A Strong, Economical, and Efficient MoE Language Model](https://arxiv.org/abs/2405.04434)
- [RoFormer: Enhanced Transformer with Rotary Position Embedding](https://arxiv.org/abs/2104.09864)
- [Training language models to follow instructions with human feedback (InstructGPT)](https://arxiv.org/abs/2203.02155)
