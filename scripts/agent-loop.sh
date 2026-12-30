#!/usr/bin/env bash
# Works through the Linear backlog one issue per fresh Claude Code session.
#
#   scripts/agent-loop.sh              run until nothing is ready
#   scripts/agent-loop.sh 3            run at most 3 iterations
#   scripts/agent-loop.sh --once       same as 1, for watching a single run
#
# Stop at any time with Ctrl-C. Logs go to .claude/loop/logs/.

set -uo pipefail

MAX_ITERATIONS="${1:-1000}"
[ "$MAX_ITERATIONS" = "--once" ] && MAX_ITERATIONS=1

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PROMPT_FILE="$ROOT/.claude/loop/next-issue.md"
LOG_DIR="$ROOT/.claude/loop/logs"
LIMIT_WAIT_SECONDS=1800   # wait when the subscription usage limit is hit
MAX_NO_PROGRESS=3         # stop after this many iterations in a row without a DONE

# Use the Claude subscription you're logged in with, never API billing.
unset ANTHROPIC_API_KEY ANTHROPIC_AUTH_TOKEN

cd "$ROOT" || exit 1
mkdir -p "$LOG_DIR"

# Use the Node version in .nvmrc (Next.js 16 needs Node 20.9 or newer).
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [ -s "$NVM_DIR/nvm.sh" ]; then
  # shellcheck disable=SC1091
  . "$NVM_DIR/nvm.sh"
  nvm use --silent >/dev/null || { echo "nvm couldn't switch to the version in .nvmrc. Run: nvm install"; exit 1; }
fi
node_major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
if [ "$node_major" -lt "$(tr -dc '0-9' < .nvmrc)" ]; then
  echo "Node $(node -v 2>/dev/null || echo 'not found') is active, but .nvmrc asks for $(cat .nvmrc). Install nvm or switch Node first."
  exit 1
fi

log() { printf '[%s] %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$*" | tee -a "$LOG_DIR/loop.log"; }

BRANCH="dev"   # agents work here; Lucas merges dev into main at launch

require_clean_branch() {
  if [ "$(git rev-parse --abbrev-ref HEAD)" != "$BRANCH" ]; then
    log "Not on $BRANCH. Run: git switch $BRANCH"; exit 1
  fi
  if [ -n "$(git status --porcelain)" ]; then
    log "Working tree has uncommitted changes. Review them, then run again."; exit 1
  fi
  if git ls-remote --exit-code --heads origin "$BRANCH" >/dev/null 2>&1; then
    git pull --ff-only --quiet origin "$BRANCH" || { log "git pull failed. Stopping."; exit 1; }
  fi
}

no_progress=0
iteration=0

while [ "$iteration" -lt "$MAX_ITERATIONS" ]; do
  iteration=$((iteration + 1))
  require_clean_branch

  run_log="$LOG_DIR/$(date '+%Y%m%d-%H%M%S')-run$iteration.log"
  log "Iteration $iteration started. Log: ${run_log#$ROOT/}"

  claude -p "$(cat "$PROMPT_FILE")" \
    --permission-mode acceptEdits \
    --permission-prompts none \
    > "$run_log" 2>&1
  status=$?

  result="$(grep -E '^RESULT: ' "$run_log" | tail -n 1)"
  log "Iteration $iteration finished (exit $status): ${result:-no RESULT line}"

  case "$result" in
    "RESULT: DONE "*)
      no_progress=0
      ;;
    "RESULT: NOTHING-READY")
      log "No issue is ready. Check Linear for issues labeled Blocked or waiting on you."
      exit 0
      ;;
    "RESULT: BROKEN")
      log "The agent reported the project is broken. See ${run_log#$ROOT/}."
      exit 1
      ;;
    *)
      if grep -qiE 'usage limit|rate limit|limit reached' "$run_log"; then
        log "Usage limit reached. Waiting $((LIMIT_WAIT_SECONDS / 60)) minutes."
        sleep "$LIMIT_WAIT_SECONDS"
        iteration=$((iteration - 1))   # don't count this attempt
        continue
      fi
      no_progress=$((no_progress + 1))
      ;;
  esac

  if [ -n "$(git status --porcelain)" ]; then
    log "The agent left uncommitted changes. Review them before running again."
    exit 1
  fi

  if [ "$no_progress" -ge "$MAX_NO_PROGRESS" ]; then
    log "$MAX_NO_PROGRESS iterations in a row without finishing an issue. Stopping."
    exit 1
  fi

  sleep 5
done

log "Reached the iteration limit ($MAX_ITERATIONS)."
