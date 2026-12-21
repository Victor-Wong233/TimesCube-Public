# 多终端协作

GitHub 的 `main` 存放整合结果，远端 `task/<短名>` 表示有人在做这项工作。一个分支同时只有一个写入者。讨论可以并行，独立提案各用自己的文件。无需共用聊天历史，也无需多人编辑同一张任务表。

外部协作者可先 Fork，用自己的仓库地址作为 origin，在分支上提交改动并向上游发起 PR。以下领取流程面向有目标仓库写入权限的成员。提交及公开讨论前请检查作者信息、截图、日志和附件。

## 领取

在主目录运行 `node tools/task.mjs list` 查看其他终端的任务。以下是三条独立示例，按实际工作选用并改名。`start` 会创建目录并推送一条任务声明，讨论阶段无需运行。

```sh
node tools/task.mjs start desk-scene claude docs/proposals/desk/claude.md
node tools/task.mjs start enclosure antigravity integrations/blender/export assets/models/enclosure
node tools/task.mjs start preview codex src/preview tests/preview
```

短名用小写英文、数字和连字符，每次任务换新名。后面逐个写文件或目录的仓库相对路径，带空格时加引号。用具体路径减少不必要的等待。

工具从远端 main 独立克隆到主目录旁的 `TimesCube-短名-agent`，沿用当前仓库的 Git 作者身份并启用提交检查。**切换到它打印的目录再编辑**，不用在主目录切分支。未提交文件和本机原件不会被复制。若工具无法写入同级目录，可在可写位置先克隆主目录再领取。

领取前后都会比对远端声明和已推送的改动。同名任务竞争时后一次推送会被 Git 拒绝。路径检查会识别大小写和父子目录重叠，无法发现不同文件中互相矛盾的业务逻辑。并发领取后如出现重叠提示，暂停重叠部分，保留两个分支并协商范围。不要删除他人工作。

## 实施与整合

- 先用一个 Issue 或一份提案明确目标、验收和依赖。不同 Agent 可以独立提建议。模型节点名、坐标、数据结构等跨任务接口先约定版本，指定唯一维护人。跨文件语义冲突由整合者复查。
- 同机的预览端口、缓存、导出文件分别隔离。既有服务仅在确认对应同一任务时复用。不要以启动另一份程序的方式接管用户正在编辑的 Blender 场景。
- 按具体文件运行 `git add`。提交前执行以下检查，另跑与功能相关的测试。`check` 会核对本地改动与其他任务路径，并检查本分支是否包含最新主线和远端同名分支。

```sh
git diff --cached --stat
git diff --cached --check
node tools/check.mjs
node tools/task.mjs check
```

- 有新提交时先看 `git log --oneline --left-right HEAD...origin/main` 和 `git status`。在自己的任务分支保存本次工作，按需快进同步远端任务分支，再合并 `origin/main`，逐项处理冲突并复测。不能覆盖他人变更或强推。
- `git commit` 后 `git push`，向 main 提交 PR。由整合者复核交互、硬件假设和测试，默认 squash 合并。合并后 GitHub 自动清理已合并的远端任务分支，本机目录保留。在干净的主目录用 `git pull --ff-only` 获取结果。
- 取消或遗留任务需先确认没有未交付的工作，由持有者处理自己的分支。只有远端分支消失后，领取列表才会释放相应范围。清理前核对 PR 和本机未提交内容。

## 中途换电脑或换 Agent

原执行者先提交并推送，记录分支、提交号、负责范围、运行命令、未决问题，并明确暂停写入。接手者先确认交接，再在独立目录检出已有任务，勿重新 start。示例中的分支和目录请按实际替换。

```sh
git clone -b task/desk-scene "替换为仓库克隆地址" TimesCube-resume
cd TimesCube-resume
git config --local core.hooksPath .githooks
git config --local pull.ff only
git log -1 --oneline
node tools/task.mjs check
```

`list` 显示最初领取者，后续接手人以交接记录为准。共享仓库不意味着自动同步本地原件、工具运行状态或未提交的改动。
