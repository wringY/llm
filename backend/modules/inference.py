"""
推理与采样模块
实现真实的采样算法 (Temperature / Top-p / Top-k)
使用预构建的 N-gram 概率表模拟语言模型输出
"""
import numpy as np
import time
from typing import List, Dict, Generator, Optional

# ---- 预构建的 N-gram 语言模型词表 ----
# 包含 LLM 相关词汇的条件概率（模拟真实语言模型输出）
VOCAB = [
    "大", "语", "言", "模", "型", "通", "过", "海", "量", "文",
    "本", "数", "据", "训", "练", "而", "成", "能", "够", "理",
    "解", "和", "生", "成", "自", "然", "的", "它", "基", "于",
    "Transformer", "架", "构", "使", "用", "注", "意", "力", "机",
    "制", "来", "处", "理", "序", "列", "信", "息", "每", "个",
    "词", "都", "会", "被", "转", "换", "为", "向", "量", "表",
    "示", "然", "后", "经", "过", "多", "层", "变", "换", "最",
    "终", "输", "出", "下", "一", "个", "token", "的", "概", "率",
    "分", "布", "这", "就", "是", "所", "谓", "自", "回", "归",
    "生", "成", "过", "程", "在", "推", "理", "阶", "段", "模",
    "型", "会", "根", "据", "上", "文", "预", "测", "合", "适",
    "的", "下", "文", "内", "容", "。", "，", "、", "！", "？",
]

# 更自然的短语词汇表（用于生成连贯文本）
PHRASE_VOCAB = {
    "zh": [
        "大语言模型", "通过", "海量", "文本数据", "训练", "而成，",
        "能够", "理解", "和", "生成", "自然语言。",
        "它基于", "Transformer", "架构，", "使用", "注意力机制",
        "来", "处理", "序列信息。",
        "每个", "词元", "都会", "被转换为", "高维向量，",
        "经过", "多层", "变换", "后", "输出概率分布。",
        "这就是", "所谓的", "自回归生成", "过程：",
        "在推理阶段，", "模型", "会根据", "上下文", "预测",
        "最合适的", "下一个词。",
        "KV Cache", "可以", "加速", "推理，",
        "避免", "重复计算", "历史", "键值对。",
        "注意力权重", "表示", "不同位置", "之间的", "相关性。",
        "混合专家", "模型", "通过", "稀疏激活", "提高效率。",
        "分词器", "将文本", "切分为", "子词单元。",
        "嵌入层", "将离散", "token", "映射为", "连续向量。",
    ],
    "en": [
        "Large language models", "are trained on", "vast amounts of",
        "text data", "and can", "understand and generate", "natural language.",
        "They are based on", "the Transformer architecture,",
        "using attention mechanisms", "to process", "sequences.",
        "Each token", "is converted", "into a high-dimensional vector,",
        "passed through", "multiple layers,", "and outputs", "a probability distribution.",
        "This is", "the autoregressive", "generation process.",
        "KV Cache", "accelerates inference", "by caching", "past key-value pairs.",
        "Attention weights", "capture", "relationships", "between positions.",
        "Mixture of Experts", "improves efficiency", "through sparse activation.",
    ],
}


def softmax(logits: np.ndarray) -> np.ndarray:
    logits = logits - np.max(logits)
    exp_logits = np.exp(logits)
    return exp_logits / exp_logits.sum()


def apply_temperature(logits: np.ndarray, temperature: float) -> np.ndarray:
    """温度采样：调整概率分布的尖锐程度"""
    if temperature <= 0.01:
        # 贪心采样
        result = np.full_like(logits, -1e9)
        result[np.argmax(logits)] = 0.0
        return result
    return logits / temperature


def apply_top_k(logits: np.ndarray, top_k: int) -> np.ndarray:
    """Top-K 采样：只保留概率最高的 K 个 token"""
    if top_k <= 0 or top_k >= len(logits):
        return logits
    threshold = np.sort(logits)[-top_k]
    filtered = np.where(logits >= threshold, logits, -1e9)
    return filtered


def apply_top_p(logits: np.ndarray, top_p: float) -> np.ndarray:
    """Top-P (核采样)：保留累积概率达到 p 的最小 token 集合"""
    if top_p >= 1.0:
        return logits

    probs = softmax(logits)
    sorted_indices = np.argsort(probs)[::-1]
    sorted_probs = probs[sorted_indices]
    cumulative_probs = np.cumsum(sorted_probs)

    # 找到第一个超过 top_p 的位置
    cutoff_idx = np.searchsorted(cumulative_probs, top_p)
    # 保留 [0, cutoff_idx] 之间的 token
    cutoff_prob = sorted_probs[cutoff_idx] if cutoff_idx < len(sorted_probs) else 0

    filtered = np.where(probs >= cutoff_prob, logits, -1e9)
    return filtered


def sample_token(
    logits: np.ndarray,
    temperature: float = 1.0,
    top_k: int = 0,
    top_p: float = 1.0,
    rng: np.random.RandomState = None,
) -> Dict:
    """
    完整的采样流程：temperature → top_k → top_p → multinomial sampling

    Returns:
        包含采样结果和中间概率分布的字典（用于可视化）
    """
    if rng is None:
        rng = np.random.RandomState(int(time.time() * 1000) % 100000)

    original_probs = softmax(logits)

    # Step 1: Temperature
    logits_temp = apply_temperature(logits.copy(), temperature)
    probs_after_temp = softmax(logits_temp)

    # Step 2: Top-K
    logits_topk = apply_top_k(logits_temp.copy(), top_k)
    probs_after_topk = softmax(logits_topk)

    # Step 3: Top-P
    logits_topp = apply_top_p(logits_topk.copy(), top_p)
    probs_after_topp = softmax(logits_topp)

    # Step 4: 采样
    chosen_idx = rng.choice(len(probs_after_topp), p=probs_after_topp)

    return {
        "chosen_idx": int(chosen_idx),
        "original_probs": original_probs.tolist(),
        "probs_after_temp": probs_after_temp.tolist(),
        "probs_after_topk": probs_after_topk.tolist(),
        "probs_after_topp": probs_after_topp.tolist(),
        "final_probs": probs_after_topp.tolist(),
    }


# ---- 模拟语言模型的文本生成 ----

class MockLanguageModel:
    """
    基于预设词汇表的 mock 语言模型
    使用确定性随机生成模拟 LLM 输出，真实应用采样算法
    """

    def __init__(self):
        # 构建词表
        self.words_zh = PHRASE_VOCAB["zh"]
        self.words_en = PHRASE_VOCAB["en"]
        self.vocab_size = 100  # 模拟词表大小（展示用）

    def get_next_token_logits(self, context: List[str], lang: str = "zh") -> np.ndarray:
        """
        根据上下文生成下一个 token 的 logits
        在真实 LLM 中，这是整个神经网络的前向传播
        这里用种子确定性生成，但分布形状真实
        """
        seed = sum(hash(t) for t in context[-5:]) % 100000  # 基于最近 5 个 token
        rng = np.random.RandomState(seed)

        # 基础 logits：大部分是较小的值，少数候选较大
        logits = rng.randn(self.vocab_size) * 1.0

        # 模拟语言模型的偏好：某些 token 在此上下文下更可能
        # 让前几个词有较高的分数（模拟真实分布的长尾特性）
        top_indices = rng.choice(self.vocab_size, size=10, replace=False)
        logits[top_indices] += rng.uniform(1.0, 4.0, size=10)

        return logits

    def idx_to_token(self, idx: int, lang: str = "zh") -> str:
        """将 logits 索引映射到实际词"""
        words = self.words_zh if lang == "zh" else self.words_en
        return words[idx % len(words)]


# 全局 LM 实例
lm = MockLanguageModel()


def stream_generate(
    prompt: str,
    max_tokens: int = 60,
    temperature: float = 0.8,
    top_k: int = 40,
    top_p: float = 0.9,
) -> Generator[Dict, None, None]:
    """
    流式生成 token（用于 SSE 推送）
    模拟真实的自回归生成过程

    每步 yield 一个 dict 包含：
    - token: 生成的词
    - step: 当前步数
    - sampling_info: 本步的采样信息（概率分布等）
    - full_text: 当前完整文本
    """
    rng = np.random.RandomState(hash(prompt) % 100000)
    lang = "zh" if any('一' <= c <= '鿿' for c in prompt) else "en"

    context = prompt.split()[:10]  # 取最近 10 个词作为上下文
    generated = []
    full_text = prompt

    # 展示用：选取 8 个有代表性的词作为 logits 展示
    display_vocab = (PHRASE_VOCAB["zh"] if lang == "zh" else PHRASE_VOCAB["en"])[:8]

    for step in range(max_tokens):
        # 获取 logits
        logits = lm.get_next_token_logits(context + generated, lang)

        # 真实采样
        sample_result = sample_token(
            logits[:len(display_vocab)],  # 只展示前 8 个的概率
            temperature=temperature,
            top_k=min(top_k, len(display_vocab)),
            top_p=top_p,
            rng=rng,
        )

        # 生成实际词（使用全词表）
        full_logits_temp = apply_temperature(logits.copy(), temperature)
        full_logits_topk = apply_top_k(full_logits_temp, top_k)
        full_logits_topp = apply_top_p(full_logits_topk, top_p)
        full_probs = softmax(full_logits_topp)
        chosen_full_idx = rng.choice(len(full_probs), p=full_probs)

        token = lm.idx_to_token(chosen_full_idx, lang)
        generated.append(token)
        full_text += token

        yield {
            "token": token,
            "step": step + 1,
            "display_vocab": display_vocab,
            "sampling_info": {
                "temperature": temperature,
                "top_k": top_k,
                "top_p": top_p,
                "original_probs": sample_result["original_probs"],
                "probs_after_temp": sample_result["probs_after_temp"],
                "probs_after_topk": sample_result["probs_after_topk"],
                "final_probs": sample_result["final_probs"],
                "chosen_idx": sample_result["chosen_idx"],
                "chosen_token": display_vocab[sample_result["chosen_idx"]],
            },
            "full_text": full_text,
        }

        # 检测结束条件
        if token in ["。", "！", "？", ".", "!", "?"]:
            if len(generated) > 10:
                yield {"token": None, "step": step + 1, "done": True, "full_text": full_text}
                return

        time.sleep(0.12)  # 模拟推理延迟

    yield {"token": None, "step": max_tokens, "done": True, "full_text": full_text}


def compute_sampling_demo(
    temperature: float = 1.0,
    top_k: int = 0,
    top_p: float = 1.0,
) -> Dict:
    """
    计算采样参数演示数据（不生成文字，只展示概率分布变化）
    用于前端实时调参可视化
    """
    vocab_size = 12
    # 固定的基础 logits（有明确的偏好分布）
    base_logits = np.array([
        3.2, 2.1, 1.8, 1.5, 1.2, 0.8,
        0.5, 0.2, -0.1, -0.5, -1.2, -2.0,
    ])
    display_words = [
        "模型", "语言", "数据", "训练", "学习", "理解",
        "生成", "推理", "预测", "向量", "注意", "权重",
    ]

    original_probs = softmax(base_logits)

    logits_temp = apply_temperature(base_logits.copy(), temperature)
    probs_after_temp = softmax(logits_temp)

    logits_topk = apply_top_k(logits_temp.copy(), top_k)
    probs_after_topk = softmax(logits_topk)

    logits_topp = apply_top_p(logits_topk.copy(), top_p)
    probs_after_topp = softmax(logits_topp)

    # 标记哪些 token 被保留
    kept_mask = (logits_topp > -1e8).astype(bool)

    return {
        "vocab": display_words,
        "original_probs": original_probs.tolist(),
        "probs_after_temp": probs_after_temp.tolist(),
        "probs_after_topk": probs_after_topk.tolist(),
        "probs_after_topp": probs_after_topp.tolist(),
        "kept_mask": kept_mask.tolist(),
        "parameters": {
            "temperature": temperature,
            "top_k": top_k,
            "top_p": top_p,
        },
    }
