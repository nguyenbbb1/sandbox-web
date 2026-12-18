const fs = require('fs');
const path = require('path');

const ARMY_ROOT = path.resolve(__dirname, '..');
const ROSTER_PATH = path.join(ARMY_ROOT, 'roster.json');

const errors = [];
const warnings = [];

function checkFile(relPath, label) {
  const fullPath = path.join(ARMY_ROOT, relPath);
  if (!fs.existsSync(fullPath)) {
    errors.push(`Missing ${label}: ${relPath}`);
    return null;
  }
  const content = fs.readFileSync(fullPath, 'utf8');
  if (content.trim().length < 50) {
    warnings.push(`${label} looks unexpectedly short: ${relPath}`);
  }
  return content;
}

const roster = JSON.parse(fs.readFileSync(ROSTER_PATH, 'utf8'));

// 1. Validate rules, workflows, memory
const ruleCodes = new Set();
for (const r of roster.rules || []) {
  checkFile(r, 'rule');
  const m = path.basename(r).match(/^(\d{2})-/);
  if (m) ruleCodes.add(m[1]);
}
for (const w of roster.workflows || []) checkFile(w, 'workflow');
for (const m of roster.memoryFiles || []) checkFile(m, 'memory');

// 2. Validate agents
const allAgents = new Map();
const tierCounts = { fast: 0, balanced: 0, deep: 0 };
const execModeCounts = { 'parallel-safe': 0, 'exclusive-lock': 0, orchestrator: 0 };
let vetoCount = 0;

for (const squad of roster.squads || []) {
  for (const agent of squad.agents || []) {
    if (allAgents.has(agent.id)) {
      errors.push(`Duplicate agent id: ${agent.id}`);
    }
    allAgents.set(agent.id, agent);

    const content = checkFile(agent.file, `agent (${agent.id})`);
    if (content && !content.includes('System Prompt')) {
      warnings.push(`Agent ${agent.id} is missing a System Prompt section`);
    }

    if (agent.veto) vetoCount += 1;
    if (tierCounts[agent.modelTier] !== undefined) tierCounts[agent.modelTier] += 1;
    else errors.push(`Invalid modelTier for ${agent.id}: ${agent.modelTier}`);

    if (execModeCounts[agent.executionMode] !== undefined) execModeCounts[agent.executionMode] += 1;
    else errors.push(`Invalid executionMode for ${agent.id}: ${agent.executionMode}`);

    if (!Array.isArray(agent.requiredRules) || !agent.requiredRules.includes('00')) {
      errors.push(`Agent ${agent.id} must include rule "00" (Constitution) in requiredRules`);
    } else {
      for (const code of agent.requiredRules) {
        if (!ruleCodes.has(code)) {
          errors.push(`Agent ${agent.id} references unknown rule code "${code}"`);
        }
      }
    }
  }
}

// 3. Validate total counts
if (allAgents.size !== roster.totalAgents) {
  errors.push(`totalAgents mismatch: roster says ${roster.totalAgents}, found ${allAgents.size}`);
}
if ((roster.squads || []).length !== roster.totalSquads) {
  errors.push(`totalSquads mismatch: roster says ${roster.totalSquads}, found ${(roster.squads || []).length}`);
}

// 4. Validate execution profiles & parallel groups reference real agents
for (const [profileName, profile] of Object.entries(roster.executionProfiles || {})) {
  checkFile(profile.workflow, `profile ${profileName} workflow`);
  for (const agentId of profile.defaultAgents || []) {
    if (!allAgents.has(agentId)) {
      errors.push(`Profile ${profileName} references unknown agent: ${agentId}`);
    }
  }
}

for (const [groupName, members] of Object.entries(roster.parallelGroups || {})) {
  for (const agentId of members) {
    if (!allAgents.has(agentId)) {
      errors.push(`Parallel group ${groupName} references unknown agent: ${agentId}`);
    }
  }
}

// 5. Print summary report
console.log('===============================================');
console.log(`AGENT ARMY VALIDATOR — v${roster.version}`);
console.log('===============================================');
console.log(`Squads          : ${roster.squads.length}`);
console.log(`Total Agents    : ${allAgents.size} (VETO Gatekeepers: ${vetoCount})`);
console.log(`Rules           : ${roster.rules.length}`);
console.log(`Workflows       : ${roster.workflows.length}`);
console.log(`Shared Memory   : ${roster.memoryFiles.length}`);
console.log(`Model Tiers     : fast=${tierCounts.fast}, balanced=${tierCounts.balanced}, deep=${tierCounts.deep}`);
console.log(`Execution Modes : parallel-safe=${execModeCounts['parallel-safe']}, exclusive-lock=${execModeCounts['exclusive-lock']}, orchestrator=${execModeCounts.orchestrator}`);
console.log('-----------------------------------------------');

if (warnings.length > 0) {
  console.log(`Warnings (${warnings.length}):`);
  for (const w of warnings) console.log(`  [WARN] ${w}`);
}

if (errors.length > 0) {
  console.error(`Errors (${errors.length}):`);
  for (const e of errors) console.error(`  [ERR]  ${e}`);
  process.exit(1);
}

console.log('STATUS: PASS — Đội quân sẵn sàng tác chiến ở hiệu suất tối đa!');
