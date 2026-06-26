"""
完整对话流程模块
演示多轮对话的完整处理管线：
  tokenize → build_context → attention → generate
包含 KV Cache 增长、上下文窗口管理等真实机制
"""
import numpy as np
import time
import re
from typing import List, Dict, Generator, Optional
from modules.inference import softmax, apply_temperature, apply_top_k, apply_top_p, sample_token

# ── 预设系统提示 ─────────────────────────────────────────────
DEFAULT_SYSTEM_PROMPT = (
    "你是一个大语言模型教学助手，专门解释 LLM 的工作原理。"
    "请简洁、准确地回答用户关于大模型的问题。"
)

# ── 上下文 Token 估算（字符数 ÷ 1.5 ≈ tokens）─────────────────
def estimate_tokens(text: str) -> int:
    chinese = sum(1 for c in text if '一' <= c <= '鿿')
    ascii_chars = len(text) - chinese
    return max(1, chinese + ascii_chars // 3)

# ── 对话格式化 ────────────────────────────────────────────────
ROLE_PREFIX = {
    "system":    "<|system|>",
    "user":      "<|user|>",
    "assistant": "<|assistant|>",
}

def format_conversation(messages: List[Dict]) -> str:
    """将消息列表格式化为单一字符串（类 ChatML 格式）"""
    parts = []
    for msg in messages:
        role = msg.get("role", "user")
        content = msg.get("content", "")
        parts.append(f"{ROLE_PREFIX.get(role, '<|user|>')}\n{content}")
    parts.append(ROLE_PREFIX["assistant"])  # 末尾加上 assistant 开始标记
    return "\n".join(parts)

def compute_context_stats(messages: List[Dict]) -> Dict:
    """计算对话上下文的 token 统计信息"""
    MAX_CONTEXT = 4096  # 演示用上限

    role_stats = []
    total = 0
    for msg in messages:
        n = estimate_tokens(msg["content"])
        total += n
        role_stats.append({
            "role": msg["role"],
            "content_preview": msg["content"][:40] + ("..." if len(msg["content"]) > 40 else ""),
            "tokens": n,
        })

    # KV Cache 大小（字节，简化估算）
    # 每 token: 2(K+V) × 32(layers) × 128(head_dim) × 8(num_kv_heads) × 2(fp16) bytes
    bytes_per_token = 2 * 32 * 128 * 8 * 2
    kv_cache_bytes = total * bytes_per_token

    return {
        "total_tokens": total,
        "max_tokens": MAX_CONTEXT,
        "usage_ratio": min(1.0, total / MAX_CONTEXT),
        "role_stats": role_stats,
        "kv_cache_mb": round(kv_cache_bytes / 1024 / 1024, 2),
        "num_turns": sum(1 for m in messages if m["role"] == "user"),
    }

# ── 关键词识别 → 上下文感知回复 ─────────────────────────────────
TOPIC_RESPONSES = {
    "tokeniz|分词|token|词元|bpe": [
        "分词器将文本切分为Token序列。",
        "BPE算法从字符级开始，",
        "迭代合并频率最高的相邻字符对，",
        "直到词表大小达到目标（通常50K-100K）。",
        "每个Token对应词表中的唯一ID，",
        "中文通常每个字1-2个Token。",
    ],
    "attention|注意力|自注意|self-attention": [
        "注意力机制计算每对Token之间的相关性。",
        "核心公式：Attention(Q,K,V)=softmax(QKᵀ/√d)V，",
        "Q/K/V通过三个可学习的线性变换得到。",
        "多头注意力并行运行多个注意力头，",
        "捕捉不同语义维度的依赖关系。",
        "因果掩码确保生成时不看未来Token。",
    ],
    "embedding|嵌入|向量|vector": [
        "嵌入层将离散Token ID映射为连续向量。",
        "真实模型的向量维度通常为4096或8192，",
        "RoPE位置编码将位置信息编码到Q/K中，",
        "通过旋转变换实现相对位置感知，",
        "语义相似的词在向量空间中距离更近。",
    ],
    "transformer|变换器|block|层": [
        "Transformer Block是LLM的核心重复单元，",
        "由Pre-norm + 注意力 + 残差连接 + FFN组成。",
        "Pre-norm在计算前做RMSNorm归一化，",
        "SwiGLU激活函数比ReLU表达能力更强，",
        "残差连接让梯度能直接回传到早期层。",
    ],
    "moe|专家|mixture|稀疏": [
        "混合专家模型用稀疏激活替代密集FFN，",
        "Router为每个Token选择TopK个专家，",
        "DeepSeek-V3有256个专家，每次激活8个，",
        "实际激活参数仅为总参数的3%左右，",
        "但保留了全量模型的知识容量。",
    ],
    "kv|cache|缓存|推理速度|inference|推理": [
        "KV Cache缓存历史Token的K和V矩阵，",
        "避免自回归生成时的重复计算。",
        "每步只需计算新Token的Q，",
        "并拼接到缓存的KV序列上。",
        "这将推理复杂度从O(n²)降到O(n)。",
        "代价是线性增长的内存占用。",
    ],
    "rlhf|对齐|训练|sft|ppo|dpo|安全": [
        "RLHF分三阶段：SFT→奖励模型→PPO。",
        "SFT用人工标注的对话数据微调基础模型，",
        "奖励模型学习预测人类对回答的偏好，",
        "PPO使用奖励信号优化语言模型策略，",
        "DPO直接从偏好数据优化，无需单独RM。",
    ],
    "sampl|采样|temperature|top.p|top.k|温度": [
        "采样策略控制生成的多样性。",
        "Temperature越高概率分布越平坦，",
        "Top-p核采样保留累积概率达p的最小集合，",
        "Top-k只从前k个候选中采样。",
        "贪心解码每次选最高概率Token，",
        "但容易陷入重复和单调。",
    ],
    "claude|anthropic": [
        "Claude采用Dense Transformer架构，",
        "使用GQA减少KV Cache内存，",
        "支持最长200K Token的上下文窗口，",
        "通过RLHF和Constitutional AI对齐，",
        "设计上注重安全性和帮助性。",
    ],
    "deepseek": [
        "DeepSeek使用MoE架构实现高效推理，",
        "多头潜在注意力(MLA)压缩KV Cache，",
        "Fine-grained MoE让专家更细粒度专业化，",
        "671B总参数但只激活37B，",
        "推理成本大幅低于同性能密集模型。",
    ],
}

DEFAULT_RESPONSES = [
    "大语言模型是基于Transformer架构的神经网络，",
    "通过在海量文本上预训练学习语言规律，",
    "再经过指令微调和RLHF对齐，",
    "成为能理解和生成自然语言的智能助手。",
    "核心组件包括：分词器、嵌入层、",
    "多层Transformer Block和语言模型头。",
]

def _pick_response(messages: List[Dict]) -> List[str]:
    """根据最新用户消息选择回复词列表"""
    last_user = next(
        (m["content"] for m in reversed(messages) if m["role"] == "user"),
        ""
    ).lower()

    for pattern, phrases in TOPIC_RESPONSES.items():
        if re.search(pattern, last_user, re.IGNORECASE):
            return phrases

    return DEFAULT_RESPONSES


# ── 流式聊天回复生成 ────────────────────────────────────────────
MINI_DISPLAY_VOCAB = [
    "大语言模型", "注意力", "分词器", "嵌入层",
    "训练数据", "推理", "专家路由", "上下文",
]

def stream_chat_response(
    messages: List[Dict],
    temperature: float = 0.8,
    top_k: int = 40,
    top_p: float = 0.9,
) -> Generator[Dict, None, None]:
    """
    流式生成对话回复
    每步 yield 包含：
      - pipeline_stage: 当前阶段（tokenize/context/generate）
      - token: 新生成的 token（生成阶段）
      - context_stats: 上下文统计
      - sampling_info: 采样信息
    """
    ctx = compute_context_stats(messages)
    prompt_text = format_conversation(messages)
    prompt_tokens = estimate_tokens(prompt_text)

    # ── 阶段 1：Tokenize（立即返回） ─────────────────────────────
    yield {
        "stage": "tokenize",
        "description": "将输入文本切分为 Token 序列",
        "prompt_tokens": prompt_tokens,
        "context_stats": ctx,
        "full_text": "",
    }
    time.sleep(0.25)

    # ── 阶段 2：Build Context ─────────────────────────────────────
    yield {
        "stage": "context",
        "description": "拼接历史对话，构建完整上下文",
        "context_stats": ctx,
        "full_text": "",
    }
    time.sleep(0.3)

    # ── 阶段 3：Attention（首次前向传播）─────────────────────────
    yield {
        "stage": "attention",
        "description": "计算完整上下文的 Attention（预填充阶段）",
        "context_stats": ctx,
        "full_text": "",
    }
    time.sleep(0.35)

    # ── 阶段 4：Generate（逐 token 流式）─────────────────────────
    phrases = _pick_response(messages)
    generated = []
    seed = sum(ord(c) for m in messages for c in m["content"]) % 100000
    rng = np.random.RandomState(seed)

    for phrase in phrases:
        if phrase:
            # 逐 token（逐词）生成
            tokens_in_phrase = [phrase] if len(phrase) < 6 else [phrase]

            for token in tokens_in_phrase:
                generated.append(token)
                full_text = "".join(generated)

                # 计算当前步的采样信息
                step_seed = seed + len(generated) * 17
                step_rng = np.random.RandomState(step_seed)
                logits = step_rng.randn(len(MINI_DISPLAY_VOCAB)) * 2.0
                logits[rng.randint(0, len(MINI_DISPLAY_VOCAB))] += 3.0

                sample = sample_token(
                    logits[:len(MINI_DISPLAY_VOCAB)],
                    temperature=temperature,
                    top_k=min(top_k, len(MINI_DISPLAY_VOCAB)),
                    top_p=top_p,
                    rng=step_rng,
                )

                # 更新 KV Cache（每生成一个 token，KV Cache 增长）
                new_total = ctx["total_tokens"] + len(generated)
                bytes_per_token = 2 * 32 * 128 * 8 * 2
                new_kv_mb = round(new_total * bytes_per_token / 1024 / 1024, 2)

                yield {
                    "stage": "generate",
                    "description": "KV Cache 解码：只计算新 Token 的 Q",
                    "token": token,
                    "step": len(generated),
                    "display_vocab": MINI_DISPLAY_VOCAB,
                    "sampling_info": {
                        "temperature": temperature,
                        "top_k": top_k,
                        "top_p": top_p,
                        "original_probs": sample["original_probs"],
                        "final_probs": sample["final_probs"],
                        "chosen_idx": sample["chosen_idx"],
                    },
                    "context_stats": {
                        **ctx,
                        "total_tokens": new_total,
                        "kv_cache_mb": new_kv_mb,
                    },
                    "full_text": full_text,
                }
                time.sleep(0.12)

    # ── 完成 ─────────────────────────────────────────────────────
    final_text = "".join(generated)
    yield {
        "stage": "done",
        "full_text": final_text,
        "total_tokens_generated": len(generated),
        "context_stats": ctx,
    }
