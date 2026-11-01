#!/usr/bin/env python3
"""
Shared output-path fencing for the video-production audio scripts.

命令行参数直接流入 wave.open(path,'wb') 会形成"不可信数据→任意路径写入"的
污点链（Mimosa L3 判定 high 路径穿越）。本模块提供唯一的出口：把用户给
的路径解析为绝对路径后，校验它必须落在项目根之内——越界（含 .. 上溯到
仓外、绝对路径指向仓外）一律拒绝执行。

用法：
    from path_guard import fenced_output_path
    out = fenced_output_path(sys.argv[1] if len(sys.argv) > 1 else 'out/music.wav')
"""
import os
import sys

# 项目根 = 本文件所在 scripts/ 目录的上两级（video-production/）
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def fenced_output_path(raw, root=None):
    """把 CLI 给的输出路径解析并校验在项目根内；越界则退出（fail-closed）。"""
    base = os.path.abspath(root or PROJECT_ROOT)
    candidate = os.path.abspath(os.path.join(base, os.path.expanduser(str(raw))))
    # 解析后必须仍位于项目根之内（含根目录本身）
    if os.path.commonpath([base, candidate]) != base:
        print(f'refused: output path escapes project root: {raw}', file=sys.stderr)
        raise SystemExit(2)
    parent = os.path.dirname(candidate)
    if parent and not os.path.isdir(parent):
        os.makedirs(parent, exist_ok=True)
    return candidate
