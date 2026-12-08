# opencode 事实基线（brood 适配依据）

实测环境：opencode v2.4.2（2026-12）。API 自称 experimental，每次使用前跑 `doctor`。

## 端点

| 用途 | 调用 |
|---|---|
| 建子会话（带通知） | `POST /api/session {parentID, title, agent, permissions}` |
| 派任务 | `POST /api/session/{id}/prompt {text}` |
| 投递非用户上下文 | `POST /api/session/{id}/synthetic {text, description, resume:false}` |
| 读父会话消息 | `GET /api/session/{id}/context` → `data[]` |
| 改名/打退役标记 | `PATCH /api/session/{id} {title}` |
| 列子会话 | `GET /api/session?parentID=<id>` |

`POST /api/session` 的 `parentID` 说明原话：子会话每次跑完会把最后回复以
`<background-result kind="subagent">` 送进父会话并唤醒父会话。**回传链路在服务端，不需要协调者轮询，也不需要内置 `subagent` 工具。**

`note` 投递的是 `synthetic`（API 消息类型），不是 user prompt，实测语义如下：

1. 对**运行中**会话投递 `synthetic {resume:false}`：在当次 run 的**下一次模型调用**即可见（默认 delivery=steer）。
2. 对**已 idle** 会话投递 `resume:false`：进入 inbox（收件箱），**下一次启动**才送达；不立即、不丢失。
3. `resume:true`：立即启动一次 run，无需额外 prompt。
4. 同一会话连续投递多条：FIFO；synthetic 在转录里排在触发它的 user prompt 之前。
5. 同一 `id` 重投：返回原条目，**改文本会被静默忽略**（不报错、不更新）。
6. 跨会话复用同一 `id`：`409 ConflictError`。
7. `GET /api/session/{id}/message` **不返回 inbox 条目**，返回 `[]` 不代表注记不存在。

未验证：`delivery=queue` 在运行中的时机；`resume:true` 对运行中会话的表现；注记晚于最后一次模型调用时是否只能下次 run 才见到；服务端重启 / staged-revert 后的持久性。

## 为什么不用 `POST /api/session/{id}/fork`

fork 能复制父会话到指定 boundary，但它有三个问题：

1. 产出的是**根会话**（`parentID` 为空），没有回传、没有唤醒，等于孤儿；
2. 复制的是**整段父历史**，token 全额计费，与本技能的上下文预算律冲突；
3. 父会话已压缩时，fork 继承的是**摘要**而非一手细节，"热上下文"档退化。

需要携带上下文时，用 `tail:N`：取父会话**最后 N 个用户轮**（以 user 消息为锚，助手回复与注记跟着该轮一起带），
截断后 synthetic 注入一个**真正的子会话**。既保住血缘与回传，又把成本压到按需。

## 账本

位置：`${BROOD_STATE:-~/.local/state/brood}/<projectID>.jsonl`，只追加。
记录：`spawn`（module/gen/state/role/card/carry，**先于派发写入**）、`started`（prompt 成功）、`note`、`retire`（含 why）。
所以"建了会话但没跑起来"显示为 `unstarted`，不会凭空消失。

并发：同模块 spawn 先取锁（锁内写 `{pid, ts}`）。持锁进程已死或锁超过 60 秒即视为陈旧，自动抢占，
不会因为上一次中断就把该模块永久锁死。`api()` 单次调用 60 秒超时，避免服务挂起时无限阻塞。

账本是身份的权威来源；会话标题只是人读索引。模型不手改账本。

## 角色规则集

| 角色 | 追加的 deny | 允许什么 |
|---|---|---|
| `verifier` | `shell` `webfetch` `websearch` `external_directory` | 读、检索 |
| `runner` | `edit` `write` `webfetch` `websearch` `external_directory` | 读 + 执行命令做测量 |
| `author`（默认） | 无 | 按 agent 自身规则；"独占写"是约定，不是强制 |

已知限制：
- 这是**追加 deny**（在 agent 原有规则之上），不是从零白名单——全量白名单会让未列出的工具（含插件工具）不可达，模型还会吐出假的调用文本。
- `runner` 的 `edit`/`write` 被拒，但 `shell` 仍可绕道写文件（`echo >`、`sed -i`）。所以"不改文件"对 runner 是约定 + 事后核对 diff，不是物理保证。
- 每个角色都要读自己的 card；当 card 在项目目录之外时，脚本在规则集之后追加该文件及其目录的 `external_directory` allow（author 也追加），否则任务书打不开。
- card 的四段由 `spawn` 与 `handover --check` 共用同一套校验：交给当代作者叫 brief，传给下一代叫 handover，格式只有一种。匹配**按行首**，认 `## 范围`、`范围：`、`**范围**`、`- 范围`；英文键按词匹配，`verifier` 不会冒充 `verify`。

## doctor 失败即停

任一检查失败就返回非零，禁止静默降级：端点或字段漂移时，宁可不派发，也不要"以为记上了"。
