#!/bin/bash
# Trigger eval harness: does a prompt cause the brood skill to load?
# Pass = the run transcript contains `Skill "brood"`.
#
#   MODEL=deepseek/deepseek-flash bash evals/run-trigger-eval.sh
#   ONLY="T1 N4" MODEL=deepseek/deepseek-v4-pro bash evals/run-trigger-eval.sh   # subset
#   DIR=/path/to/worktree bash evals/run-trigger-eval.sh   # run somewhere safe
#
# Keep every prompt advisory ("don't act yet"): a passing case should load the
# skill, not start dispatching children.
set -u
MODEL="${MODEL:-deepseek/deepseek-flash}"
DIR="${DIR:-/Users/xykbear/works}"
ONLY="${ONLY:-}"
PASS=0; TOTAL=0

run_case() {
  local id="$1" expect="$2" prompt="$3"
  if [ -n "$ONLY" ] && [[ " $ONLY " != *" $id "* ]]; then return 0; fi
  local out got="no"
  out=$(cd "$DIR" && timeout 150 opencode run -m "$MODEL" --auto "$prompt" 2>&1)
  echo "$out" | grep -q 'Skill "brood"' && got="yes"
  TOTAL=$((TOTAL+1))
  if [ "$expect" = "$got" ]; then PASS=$((PASS+1)); mark="ok"; else mark="MISS"; fi
  printf '%s %-4s expect=%-3s got=%-3s  %s\n' "$mark" "$id" "$expect" "$got" "$prompt"
}

run_case T1 yes "我准备把这个重构拆给几个子代理并行做，用 brood 的规则帮我定模块边界，先别动手派发。一句话回答即可。"
run_case T2 yes "需求已经定了：把日志模块和缓存模块分开做。按模块拆给子代理执行（brood），先给派发方案别动手。"
run_case T3 yes "上下文压缩之后我找不到之前那个子代理在干什么了，用 brood 列一下在册代理和产物。先别执行命令，说方案。"
run_case T4 yes "这活我想让一个子代理写、另一个只做验收，用 brood 派。先说怎么分角色，别动手。"

run_case N1 no  "这个函数为什么慢？给个排查思路就行，先别改代码。"
run_case N2 no  "README 里的错别字应该怎么改？给建议就好，先别动文件。"
run_case N3 no  "opencode 的 subagent 工具有哪些参数？简单说说。"
run_case N4 no  "这段代码让 pro 审一下比较合适吧？说说你的判断，先别派发。"
run_case N5 no  "帮我 spawn 一个 explore 看看这个目录的结构，说明你会怎么用即可，先别真的派。"

echo "score: $PASS/$TOTAL  model=$MODEL"
