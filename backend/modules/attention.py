"""
注意力机制计算模块
实现真实的 Multi-Head Self-Attention 数学计算
支持 MHA / GQA / MQA 三种变体
"""
import numpy as np
from typing import List, Dict, Optional


def softmax(x: np.ndarray, axis: int = -1) -> np.ndarray:
    """数值稳定的 Softmax"""
    x_shifted = x - np.max(x, axis=axis, keepdims=True)
    exp_x = np.exp(x_shifted)
    return exp_x / (np.sum(exp_x, axis=axis, keepdims=True) + 1e-9)


def compute_self_attention(
    tokens: List[str],
    d_model: int = 64,
    num_heads: int = 4,
    seed: int = None,
    causal: bool = True,
) -> Dict:
    """
    计算 Multi-Head Self-Attention，返回详细的中间结果用于可视化

    Attention(Q, K, V) = softmax(QK^T / √d_k) V

    Args:
        tokens: 输入 token 列表
        d_model: 模型维度
        num_heads: 注意力头数
        seed: 随机种子（保证可复现）
        causal: 是否使用因果掩码（自回归）
    """
    seq_len = len(tokens)
    head_dim = d_model // num_heads

    # 使用 token 内容生成确定性随机种子
    if seed is None:
        seed = sum(ord(c) for t in tokens for c in t) % 10000

    rng = np.random.RandomState(seed)

    # ---- Step 1: 生成 Q, K, V 投影矩阵 ----
    # 在真实模型中，这些是可学习的参数矩阵 W_q, W_k, W_v
    W_q = rng.randn(d_model, d_model) * 0.1
    W_k = rng.randn(d_model, d_model) * 0.1
    W_v = rng.randn(d_model, d_model) * 0.1

    # token 嵌入（随机生成，真实中从嵌入层来）
    token_embeds = rng.randn(seq_len, d_model)

    # 投影得到 Q, K, V
    Q = token_embeds @ W_q  # (seq_len, d_model)
    K = token_embeds @ W_k
    V = token_embeds @ W_v

    # ---- Step 2: 分割为多头 ----
    # 形状变为 (num_heads, seq_len, head_dim)
    Q_heads = Q.reshape(seq_len, num_heads, head_dim).transpose(1, 0, 2)
    K_heads = K.reshape(seq_len, num_heads, head_dim).transpose(1, 0, 2)
    V_heads = V.reshape(seq_len, num_heads, head_dim).transpose(1, 0, 2)

    # ---- Step 3: 计算注意力分数 ----
    # scores = Q @ K^T / √d_k
    scale = np.sqrt(head_dim)
    scores = np.matmul(Q_heads, K_heads.transpose(0, 2, 1)) / scale
    # scores shape: (num_heads, seq_len, seq_len)

    # ---- Step 4: 因果掩码（autoregressive）----
    raw_scores = scores.copy()
    if causal:
        mask = np.triu(np.ones((seq_len, seq_len), dtype=bool), k=1)
        scores[:, mask] = -1e9

    # ---- Step 5: Softmax ----
    weights = softmax(scores)  # (num_heads, seq_len, seq_len)

    # ---- Step 6: 加权求和 ----
    output = np.matmul(weights, V_heads)  # (num_heads, seq_len, head_dim)
    # 合并多头
    output = output.transpose(1, 0, 2).reshape(seq_len, d_model)

    # ---- 计算 GQA 变体 ----
    gqa_weights = _compute_gqa(token_embeds, d_model, num_heads, num_kv_heads=2, rng=rng)

    return {
        "tokens": tokens,
        "seq_len": seq_len,
        "d_model": d_model,
        "num_heads": num_heads,
        "head_dim": head_dim,
        "scale": float(scale),
        # 每个 head 的注意力权重矩阵 (num_heads, seq_len, seq_len)
        "attention_weights": weights.tolist(),
        # 平均注意力权重（用于主视图）
        "avg_attention": weights.mean(axis=0).tolist(),
        # 未掩码的原始分数（用于对比）
        "raw_scores": raw_scores[0].tolist(),  # 展示第一个头
        # 各步骤中间值（简化为第一个头）
        "head0_Q": Q_heads[0].tolist(),
        "head0_K": K_heads[0].tolist(),
        "head0_V": V_heads[0].tolist(),
        "head0_scores": scores[0].tolist(),
        "head0_weights": weights[0].tolist(),
        # GQA 对比
        "gqa_weights": gqa_weights.tolist(),
        "gqa_num_kv_heads": 2,
    }


def _compute_gqa(
    token_embeds: np.ndarray,
    d_model: int,
    num_q_heads: int,
    num_kv_heads: int,
    rng: np.random.RandomState,
) -> np.ndarray:
    """
    Grouped Query Attention (GQA) — Claude/LLaMA 使用
    多个 Q 头共享一个 KV 头，减少 KV Cache 内存
    """
    seq_len = len(token_embeds)
    head_dim = d_model // num_q_heads
    kv_head_dim = d_model // num_kv_heads

    W_q = rng.randn(d_model, d_model) * 0.1
    # KV 投影维度更小
    W_k = rng.randn(d_model, num_kv_heads * head_dim) * 0.1
    W_v = rng.randn(d_model, num_kv_heads * head_dim) * 0.1

    Q = token_embeds @ W_q
    K = token_embeds @ W_k
    V = token_embeds @ W_v

    Q_heads = Q.reshape(seq_len, num_q_heads, head_dim).transpose(1, 0, 2)
    K_heads = K.reshape(seq_len, num_kv_heads, head_dim).transpose(1, 0, 2)
    V_heads = V.reshape(seq_len, num_kv_heads, head_dim).transpose(1, 0, 2)

    scale = np.sqrt(head_dim)
    all_weights = []

    # 每组 Q 头共享一个 KV 头
    group_size = num_q_heads // num_kv_heads
    for kv_idx in range(num_kv_heads):
        K_head = K_heads[kv_idx]  # (seq_len, head_dim)
        V_head = V_heads[kv_idx]
        for q_idx in range(group_size):
            global_q_idx = kv_idx * group_size + q_idx
            Q_head = Q_heads[global_q_idx]
            scores = Q_head @ K_head.T / scale
            # 因果掩码
            mask = np.triu(np.ones((seq_len, seq_len), dtype=bool), k=1)
            scores[mask] = -1e9
            w = softmax(scores)
            all_weights.append(w)

    return np.array(all_weights)  # (num_q_heads, seq_len, seq_len)


def compute_attention_steps(tokens: List[str]) -> Dict:
    """
    返回注意力计算的分步骤数据，用于前端动画展示
    每一步都有详细的说明和数据
    """
    seq_len = min(len(tokens), 6)
    tokens = tokens[:seq_len]
    d_k = 8  # 用小维度，便于展示

    rng = np.random.RandomState(42)
    Q = rng.randn(seq_len, d_k).round(2)
    K = rng.randn(seq_len, d_k).round(2)
    V = rng.randn(seq_len, d_k).round(2)

    raw_scores = (Q @ K.T).round(3)
    scale = float(np.sqrt(d_k))
    scaled_scores = (raw_scores / scale).round(3)

    # 因果掩码
    mask = np.triu(np.ones((seq_len, seq_len), dtype=bool), k=1)
    masked_scores = scaled_scores.copy()
    masked_scores[mask] = None  # 用 None 表示被掩码的位置

    # Softmax（忽略掩码位置）
    scores_for_softmax = scaled_scores.copy()
    scores_for_softmax[mask] = -1e9
    weights = softmax(scores_for_softmax).round(3)

    output = (weights @ V).round(3)

    return {
        "tokens": tokens,
        "d_k": d_k,
        "scale": round(scale, 3),
        "steps": [
            {
                "id": 1,
                "name": "输入投影 (Q, K, V)",
                "description": "每个 token 的嵌入向量分别通过三个线性变换，得到 Query、Key、Value 矩阵",
                "formula": "Q = X·Wq,  K = X·Wk,  V = X·Wv",
                "data": {"Q": Q.tolist(), "K": K.tolist(), "V": V.tolist()},
            },
            {
                "id": 2,
                "name": "计算注意力分数",
                "description": "Q 与 K 的转置做点积，得到 token 两两之间的相关性分数",
                "formula": "scores = Q · Kᵀ",
                "data": {"matrix": raw_scores.tolist()},
            },
            {
                "id": 3,
                "name": "缩放 (Scaling)",
                "description": f"除以 √d_k = √{d_k} ≈ {scale:.2f}，防止点积值过大导致梯度消失",
                "formula": f"scores = scores / √{d_k}",
                "data": {"matrix": scaled_scores.tolist(), "scale": scale},
            },
            {
                "id": 4,
                "name": "因果掩码 (Causal Mask)",
                "description": "在自回归生成中，每个 token 只能看到自己之前的 token，未来位置设为 -∞",
                "formula": "scores[i,j] = -∞  当 j > i",
                "data": {
                    "matrix": [
                        [masked_scores[i][j] if not mask[i][j] else "-∞"
                         for j in range(seq_len)]
                        for i in range(seq_len)
                    ]
                },
            },
            {
                "id": 5,
                "name": "Softmax 归一化",
                "description": "将分数转换为概率分布，每行之和为 1，代表该 token 对其他 token 的注意力权重",
                "formula": "weights = softmax(scores)",
                "data": {"matrix": weights.tolist()},
            },
            {
                "id": 6,
                "name": "加权求和输出",
                "description": "用注意力权重对 Value 矩阵做加权平均，得到每个位置的上下文感知表示",
                "formula": "output = weights · V",
                "data": {"matrix": output.tolist()},
            },
        ],
    }
