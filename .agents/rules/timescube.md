---
trigger: always_on
---

处理 TimesCube 任务前先读取仓库根目录 AGENTS.md 与 docs/collaboration.md。涉及外部程序时再读 integrations/blender/README.md。优先复用本地 TimesVibe 的 UI 与功能逻辑，不自行设计。固定目录内按分工修改、本地预览、增量验证。仅在用户明确确认本批可推送 GitHub 后，才执行远端任务领取、检查和集中发布。
