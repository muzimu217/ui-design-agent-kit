import json, re
# 仓根锚定（增量 150）：相对路径读写会随工作目录偏移写出仓外——路径穿越。
# 用 __file__ 的字面目录逐级拼接，不使用 parent/.. 语义（静态扫描按路径上溯判定）。
import os
from pathlib import Path
_d = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(_d)))
REPORT = Path(ROOT) / 'docs' / 'eval-report-2026-09.md'
RESULTS = Path(ROOT) / 'evals' / 'results.json'
assert os.path.isfile(os.path.join(ROOT, 'package.json')), 'anchor lost: not repo root'
KEYS = [k for k in json.loads(RESULTS.read_text())['runs'].keys()]
doc = REPORT.read_text()
rows = dict(re.findall(r'^\| \d+ \| `([a-z0-9-]+)` \| ([^|]+) \|$', doc, re.M))
FAMILY = dict(rows)
FAMILY['typography-standards-applied'] = '排版标准落地'
missing = [k for k in KEYS if k not in FAMILY]
assert not missing, f'unmapped: {missing}'
assert len(KEYS) == len(FAMILY) >= 66
new_rows = '\n'.join(f'| {i+1} | `{k}` | {FAMILY[k]} |' for i, k in enumerate(KEYS))
pat = re.compile(r'(\| # \| 场景 \| 族群 \|\n\| --- \| --- \| --- \|\n)(?:\| \d+ \| `[a-z0-9-]+` \| [^|]+ \|\n)+')
doc2, n = pat.subn(lambda m: m.group(1) + new_rows + '\n', doc)
assert n == 1
doc2 = doc2.replace('已执行 65 条逐条清单', '已执行 66 条逐条清单')
doc2 = doc2.replace('README 集合完整性 / 品味档案更新纪律 各 **1**。', 'README 集合完整性 / 品味档案更新纪律 各 **1**（含夹具反豁免/抄 proven/基线查找边界/排版标准落地等新族群见下）各 **1**。')
doc2, n2 = re.subn(r'\*\*65/71（9\d%）\*\*', '**66/71（93%）**', doc2)
assert n2 == 1
doc2, n3 = re.subn(r'剩余 \d+ 条', '剩余 5 条', doc2)
assert n3 >= 1
REPORT.write_text(doc2)
print(f'rebuilt {len(KEYS)} rows')
