# Mana Orchestrate Experimental

[Einzbern Experimental](https://github.com/tpmoonchefryan/einzbern-experimental) 的配套 Skill，本源码对应版本为 `6.0.0-experimental.7`。

仓库名标识实验分发渠道。唯一的 Skill 名为 mana-orchestrate，先读当前引擎版本，再选择工作流。两个渠道共用设备入口。保留此仓用于历史发行证明、分发绑定和配套版本验签。[公开发行记录](https://github.com/tpmoonchefryan/mana-orchestrate-experimental/releases)中的签名版本才可联网安装。

本地 `6.0.0-experimental.7` 候选未签名，只在隔离设备核对独立摘要后离线验证。模型沿用 1.0.0，正式版入口沿用 5.11.1。安装或回切其他实验版本时使用该版本的配套安装器或已验证的本机回切入口。

在实验版 .6 上，召回覆盖同一库中的项目与通用知识。未登记目录仅在能唯一确定库时自动关联。使用前核对来源、当前正文和适用条件。写前建议与任务中途补查的使用方式见[操作说明](skill/mana-orchestrate/references/operations.md)。

已有托管的正式版或旧实验版时，请先查看[迁移说明](skill/mana-orchestrate/references/experimental-update.md)，避免以第三方工具覆盖已登记的目录。

## 安装 Skill

在目标项目目录运行。该示例也关闭了第三方安装工具自身的统计。

```sh
DISABLE_TELEMETRY=1 npx skills add tpmoonchefryan/mana-orchestrate-experimental
```

然后对助手说

> 加载 Mana Orchestrate。检查当前引擎版本和可用的实验版发行包，先说明安装范围、数据备份和回切方式。

这一步可以核对安装状态。只有存在配套签名发行包时才可通过向导下载安装引擎。新安装默认关闭实验埋点。切换引擎可能影响同设备的多个宿主。

## 安装模型

发行后使用 Node.js 24.16.0 从已安装的 Skill 目录运行 `node scripts/install.mjs --version 6.0.0-experimental.7`。默认从引擎仓下载并校验 1.0.0 模型，约 371 MiB，解压后约 814 MiB。需要 uv 和 Python 3.11。安装器复用已核实的缓存，支持断点续传。只用规则时加 `--no-models`。离线安装参见[安装指南](skill/mana-orchestrate/references/experimental-install.md)。

安装 Skill 本身不下载权重。常驻服务与登录自启需单独启用。模型文件、原始训练数据和用户索引均不进入本仓。模型许可与来源见[引擎仓模型卡](https://github.com/tpmoonchefryan/einzbern-experimental/blob/main/distribution/models/MODEL-CARD.md)。

## 版本和维护

本仓由引擎仓生成。[来源记录](.github/engine-source.json) 指定唯一的引擎提交。CI 在该提交上重新生成并比较文件，检查安装器语法和 Skill 归档摘要。修改请提交至[引擎源目录](https://github.com/tpmoonchefryan/einzbern-experimental/tree/main/skill/mana-orchestrate)。

[使用入口](skill/mana-orchestrate/SKILL.md) · [安装](skill/mana-orchestrate/references/experimental-install.md) · [更新与回滚](skill/mana-orchestrate/references/experimental-update.md) · [Apache-2.0](LICENSE)

## English

This is the generated companion Skill for Einzbern Experimental `6.0.0-experimental.7`. The command above installs only the Skill. Use it to check the device and plan a matching installation. Signed release assets and model weights are separate. Experimental tracing is off by default. Read the [installation guide](skill/mana-orchestrate/references/experimental-install.md) before switching channels.
