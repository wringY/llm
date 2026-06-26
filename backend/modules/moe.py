"""
Mixture of Experts (MoE) 路由模块
参考 DeepSeek Fine-grained MoE 设计
实现真实的 TopK 路由逻辑
"""
import numpy as np
from typing import List, Dict


def softmax(x: np.ndarray, axis: int = -1) -> np.ndarray:
    x_shifted = x - np.max(x, axis=axis, keepdims=True)
    exp_x = np.exp(x_shifted)
    return exp_x / np.sum(exp_x, axis=axis, keepdims=True)


# 专家名称（用于展示）
EXPERT_NAMES = [
    "语言专家", "代码专家", "数学专家", "推理专家",
    "摘要专家", "翻译专家", "创意专家", "事实专家",
]

EXPERT_COLORS = [
    "#6366f1", "#8b5cf6", "#06b6d4", "#10b981",
    "#f59e0b", "#ef4444", "#e879f9", "#0ea5e9",
]


def compute_moe_routing(
    tokens: List[str],
    num_experts: int = 8,
    top_k: int = 2,
    d_model: int = 64,
    seed: int = None,
) -> Dict:
    """
    计算 MoE 路由分配

    DeepSeek MoE 路由逻辑:
    1. 计算 router_logits = token_embed @ expert_embed^T
    2. 对 logits 做 softmax 得到路由分数
    3. 选取 top-k 个 expert
    4. 对 top-k 分数重新归一化作为门控权重

    Args:
        tokens: 输入 token 列表
        num_experts: 专家总数
        top_k: 每个 token 激活的专家数
        d_model: 特征维度
        seed: 随机种子
    """
    seq_len = len(tokens)
    if seed is None:
        seed = sum(ord(c) for t in tokens for c in t) % 10000

    rng = np.random.RandomState(seed)

    # ---- 生成 token 特征向量 ----
    # 真实中来自前一个 transformer block 的输出
    token_features = rng.randn(seq_len, d_model)

    # ---- 路由器权重矩阵 ----
    # 每个 expert 有一个中心向量
    expert_centers = rng.randn(num_experts, d_model) * 0.5

    # ---- 计算路由 logits ----
    # router_logits[i, j] = token_i 与 expert_j 的相关性
    router_logits = token_features @ expert_centers.T  # (seq_len, num_experts)

    # 添加少量噪声（训练时用于负载均衡）
    noise = rng.randn(*router_logits.shape) * 0.05
    router_logits_noisy = router_logits + noise

    # ---- Softmax 转概率 ----
    router_probs = softmax(router_logits_noisy)  # (seq_len, num_experts)

    # ---- TopK 选择 ----
    top_k_indices = np.argsort(router_probs, axis=-1)[:, -top_k:]  # (seq_len, top_k)
    top_k_indices = np.sort(top_k_indices, axis=-1)  # 按 expert 编号排序

    # ---- 门控权重（对选中的 expert 重新归一化）----
    top_k_probs = np.take_along_axis(router_probs, top_k_indices, axis=-1)
    top_k_weights = top_k_probs / top_k_probs.sum(axis=-1, keepdims=True)

    # ---- 计算专家负载（每个 expert 被分配的 token 数）----
    expert_loads = np.zeros(num_experts, dtype=int)
    for indices in top_k_indices:
        for idx in indices:
            expert_loads[idx] += 1

    # ---- 理想负载（均匀分布）----
    ideal_load = seq_len * top_k / num_experts

    # ---- 整理输出 ----
    token_routing = []
    for i, token in enumerate(tokens):
        token_routing.append({
            "token": token,
            "position": i,
            "expert_probs": router_probs[i].tolist(),
            "selected_experts": top_k_indices[i].tolist(),
            "expert_weights": top_k_weights[i].tolist(),
            "primary_expert": int(top_k_indices[i][-1]),  # 权重最高的 expert
        })

    return {
        "tokens": tokens,
        "num_experts": num_experts,
        "top_k": top_k,
        "expert_names": EXPERT_NAMES[:num_experts],
        "expert_colors": EXPERT_COLORS[:num_experts],
        "token_routing": token_routing,
        "expert_loads": expert_loads.tolist(),
        "ideal_load": float(ideal_load),
        "load_imbalance": float(
            np.std(expert_loads) / (ideal_load + 1e-9)
        ),
        # 路由矩阵（可视化用）
        "routing_matrix": router_probs.tolist(),
    }


def compute_moe_vs_dense(seq_len: int = 10, num_experts: int = 8, top_k: int = 2) -> Dict:
    """
    对比 MoE 与 Dense FFN 的计算量
    用于展示稀疏激活的效率优势
    """
    d_model = 4096
    ffn_dim = 14336  # 典型的 FFN 隐层维度

    # Dense FFN 计算量 (FLOPs)
    # 两个线性层: 2 * seq_len * d_model * ffn_dim
    dense_flops = 2 * seq_len * d_model * ffn_dim * 2

    # MoE FFN 计算量
    # 每个 expert 是 dense FFN 的 1/num_experts
    expert_ffn_dim = ffn_dim  # 每个 expert 独立的 FFN
    # 只激活 top_k 个 expert
    moe_flops = 2 * seq_len * d_model * expert_ffn_dim * 2 * top_k
    # 路由计算
    router_flops = seq_len * d_model * num_experts * 2

    total_params_moe = num_experts * d_model * expert_ffn_dim * 2
    activated_params = d_model * expert_ffn_dim * 2 * top_k

    return {
        "dense_flops": dense_flops,
        "moe_flops": moe_flops + router_flops,
        "flops_ratio": (moe_flops + router_flops) / dense_flops,
        "total_params_moe": total_params_moe,
        "activated_params": activated_params,
        "activation_ratio": activated_params / total_params_moe,
        "num_experts": num_experts,
        "top_k": top_k,
    }
