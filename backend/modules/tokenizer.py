"""
BPE (Byte Pair Encoding) Tokenizer — 迷你实现
用于演示分词过程，包含真实的 BPE 合并逻辑
"""
import re
from collections import Counter
from typing import List, Dict, Tuple


# 预训练好的迷你词表（模拟 GPT-2 风格）
PRETRAINED_MERGES: List[Tuple[str, str]] = [
    ("t", "h"), ("th", "e"), ("i", "n"), ("a", "n"), ("in", "g"),
    ("e", "r"), ("the", " "), ("o", "n"), ("a", "t"), ("o", "r"),
    ("en", "t"), ("re", " "), ("at", "ion"), ("he", " "), ("f", "or"),
    ("s", "t"), ("or", " "), ("c", "om"), ("p", "ut"), ("com", "put"),
    ("put", "er"), ("computer", " "), ("m", "od"), ("mod", "el"),
    ("model", " "), ("l", "an"), ("lan", "gu"), ("langu", "age"),
    ("language", " "), ("to", "k"), ("tok", "en"), ("token", "s"),
    ("n", "eu"), ("neu", "ral"), ("neural", " "), ("n", "et"),
    ("net", "work"), ("network", " "), ("tr", "ain"), ("train", "ing"),
    ("training", " "), ("d", "at"), ("dat", "a"), ("data", " "),
    ("l", "ar"), ("lar", "ge"), ("large", " "), ("w", "or"),
    ("wor", "d"), ("word", " "), ("em", "bed"), ("embed", "d"),
    ("embedd", "ing"), ("att", "ent"), ("attent", "ion"),
    ("a", "re"), ("are", " "), ("w", "ei"), ("wei", "ght"),
    ("weight", "s"), ("p", "ar"), ("par", "am"), ("param", "eter"),
    ("parameter", "s"), ("l", "ay"), ("lay", "er"), ("layer", "s"),
]

TOKEN_COLORS = [
    "#6366f1", "#8b5cf6", "#06b6d4", "#10b981",
    "#f59e0b", "#ef4444", "#e879f9", "#0ea5e9",
]


class MiniTokenizer:
    """迷你 BPE 分词器，展示核心逻辑"""

    def __init__(self):
        self.merges = PRETRAINED_MERGES
        self._build_vocab()

    def _build_vocab(self):
        """构建词表：从字节开始，逐步合并"""
        # 基础词表：单字符
        self.vocab: Dict[str, int] = {}
        # 添加单字节字符
        for i in range(256):
            ch = chr(i) if i < 128 else f"<{i}>"
            self.vocab[ch] = i

        self.vocab["<|unk|>"] = 256
        self.vocab["<|pad|>"] = 257
        self.vocab["<|bos|>"] = 258
        self.vocab["<|eos|>"] = 259

        # 添加合并产生的新 token
        current_id = 260
        self.merge_vocab: Dict[Tuple[str, str], str] = {}
        for a, b in self.merges:
            new_token = a + b
            if new_token not in self.vocab:
                self.vocab[new_token] = current_id
                current_id += 1
            self.merge_vocab[(a, b)] = new_token

        self.id2token = {v: k for k, v in self.vocab.items()}

    def _word_to_chars(self, word: str) -> List[str]:
        """将单词转换为字符列表（处理 UTF-8 多字节字符）"""
        result = []
        for ch in word:
            if ord(ch) < 128:
                result.append(ch)
            else:
                # 非 ASCII 字符用 UTF-8 字节表示
                for byte in ch.encode("utf-8"):
                    result.append(f"<{byte}>")
        return result

    def _apply_merges(self, chars: List[str]) -> Tuple[List[str], List[Dict]]:
        """应用 BPE 合并规则，返回最终 token 列表 + 每步合并记录"""
        tokens = list(chars)
        steps = []

        for (a, b) in self.merges:
            new_token = a + b
            new_tokens = []
            i = 0
            merged = False
            while i < len(tokens):
                if i < len(tokens) - 1 and tokens[i] == a and tokens[i + 1] == b:
                    new_tokens.append(new_token)
                    i += 2
                    merged = True
                else:
                    new_tokens.append(tokens[i])
                    i += 1

            if merged:
                steps.append({
                    "rule": f"'{a}' + '{b}' → '{new_token}'",
                    "before": list(tokens),
                    "after": list(new_tokens),
                    "new_token": new_token,
                })
                tokens = new_tokens

        return tokens, steps

    def encode(self, text: str) -> Dict:
        """
        对文本分词，返回详细的分词结果（用于前端可视化）
        """
        # 预处理：按空格分词，保留空格
        words = re.findall(r'\S+|\s+', text)
        all_tokens = []
        all_steps = []
        word_boundaries = []

        for word in words:
            if word.strip() == "":
                # 空白符直接作为 token
                space_token = "▁" if word == " " else word
                all_tokens.append(space_token)
                word_boundaries.append(len(all_tokens) - 1)
                continue

            chars = self._word_to_chars(word)
            final_tokens, steps = self._apply_merges(chars)
            start = len(all_tokens)
            all_tokens.extend(final_tokens)
            all_steps.extend(steps)
            word_boundaries.append((start, len(all_tokens)))

        # 分配 token ID
        token_ids = []
        for t in all_tokens:
            tid = self.vocab.get(t, self.vocab["<|unk|>"])
            token_ids.append(tid)

        # 分配颜色
        colors = [TOKEN_COLORS[i % len(TOKEN_COLORS)] for i in range(len(all_tokens))]

        return {
            "text": text,
            "tokens": all_tokens,
            "token_ids": token_ids,
            "colors": colors,
            "num_tokens": len(all_tokens),
            "merge_steps": all_steps[:20],  # 最多展示 20 步
            "vocab_size": len(self.vocab),
        }


def compute_bpe_example(text: str = "transformer model") -> Dict:
    """
    演示 BPE 合并过程的简化示例，用于动画展示
    """
    # 字符级分割
    chars = list(text.lower())

    # 统计相邻字符对频率（在完整语料中）
    # 这里使用固定的示例频率
    pair_counts = Counter()
    for i in range(len(chars) - 1):
        pair_counts[(chars[i], chars[i + 1])] += 1

    # 模拟合并步骤
    steps = [{"tokens": chars[:], "pair_counts": dict(pair_counts)}]
    tokens = chars[:]

    for merge_step in range(min(8, len(tokens) - 1)):
        if len(tokens) <= 1:
            break
        # 找最高频率对
        if not pair_counts:
            break
        best_pair = max(pair_counts, key=pair_counts.get)
        new_token = best_pair[0] + best_pair[1]

        # 执行合并
        new_tokens = []
        i = 0
        while i < len(tokens):
            if (i < len(tokens) - 1 and
                    tokens[i] == best_pair[0] and
                    tokens[i + 1] == best_pair[1]):
                new_tokens.append(new_token)
                i += 2
            else:
                new_tokens.append(tokens[i])
                i += 1
        tokens = new_tokens

        # 更新计数
        pair_counts = Counter()
        for i in range(len(tokens) - 1):
            pair_counts[(tokens[i], tokens[i + 1])] += 1

        steps.append({
            "tokens": tokens[:],
            "merged_pair": f"'{best_pair[0]}' + '{best_pair[1]}' → '{new_token}'",
            "new_token": new_token,
            "pair_counts": dict(list(pair_counts.most_common(5))),
        })

    return {
        "original": text,
        "initial_chars": list(text.lower()),
        "final_tokens": tokens,
        "steps": steps,
    }


# 全局分词器实例
tokenizer = MiniTokenizer()
