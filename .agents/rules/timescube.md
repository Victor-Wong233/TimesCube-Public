---
trigger: always_on
---

处理 TimesCube 任务前先读取仓库根目录 AGENTS.md 与 docs/collaboration.md。涉及外部程序时再读 integrations/blender/README.md。执行 node tools/task.mjs list 核对其他终端的范围，修改仅在自己的任务目录进行。
