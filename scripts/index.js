const { AdvisorOrchestrator } = require("./advisor_orchestrator");
const { OpenClawConfigLoader } = require("./openclaw_config_loader");

async function main() {
  const defaultConfig = {
    runtime: {
      default_strategy: "balanced",
      max_iterations: 8
    },
    budget: {
      soft_limit_usd: 3,
      hard_limit_usd: 5,
      reserve_for_final_review_usd: 0.75
    },
    advisor: {
      cooldown_iterations: 2,
      max_calls_per_session: 4
    },
    context: {
      max_summary_chars: 4000,
      max_recent_events: 8,
      redact_keys: ["api_key", "password", "secret", "token"]
    },
    roles: {
      auto_assign_by_strength: true
    },
    telemetry: {
      output_dir: "out"
    },
    recovery: {
      executor_attempts_before_escalation: 3,
      advisor_attempts_after_escalation: 2,
      include_stack_trace: true
    }
  };

  const roles = {
    roles: {
      executors: {
        primary: {
          alias: "claude-sonnet",
          provider: "stub",
          cost_per_million_tokens: { input_usd: 3, output_usd: 15 }
        }
      },
      advisors: {
        primary: {
          alias: "claude-opus",
          provider: "stub",
          cost_per_million_tokens: { input_usd: 25, output_usd: 125 }
        }
      }
    }
  };

  const strategies = {
    strategies: {
      balanced: {
        weights: {
          task_complexity: 0.35,
          execution_failures: 0.25,
          uncertainty: 0.20,
          budget_headroom: 0.10,
          stagnation: 0.10
        },
        thresholds: {
          summon_advisor: 0.70,
          summon_advisor_critical: 0.85
        },
        policies: {
          enable_initial_review: true,
          enable_final_review: true
        }
      }
    }
  };

  const candidateModels = [
    {
      alias: "gpt-4o-mini",
      provider: "stub",
      model: "gpt-4o-mini",
      strength_score: 0.62,
      cost_score: 0.92,
      capabilities: ["tool_calling", "fast_iteration"]
    },
    {
      alias: "claude-opus",
      provider: "stub",
      model: "claude-opus",
      api_key_env: "ANTHROPIC_API_KEY",
      strength_score: 0.96,
      cost_score: 0.15,
      capabilities: ["strategic_planning", "quality_review"]
    }
  ];

  const fallbackConfiguredModels = [
    {
      alias: "gpt-4o-mini",
      provider: "stub",
      model: "gpt-4o-mini",
      strength_score: 0.62,
      cost_score: 0.92,
      capabilities: ["tool_calling", "fast_iteration"]
    }
  ];

  const discoveredConfig = new OpenClawConfigLoader().load();
  const openclawConfig = discoveredConfig.models.length > 0 || Object.keys(discoveredConfig.providers || {}).length > 0
    ? discoveredConfig
    : {
      sourcePath: null,
      sourcePaths: [],
      models: fallbackConfiguredModels,
      providers: {
        stub: {
          id: "stub",
          hasCredential: true,
          source: "openclaw-configured"
        }
      }
    };

  const task = {
    id: "example-task",
    title: "Example advisor-managed task",
    description: "Demonstrate the advisor-manager scaffold.",
    estimatedSteps: 3,
    complexity: 0.8,
    risk: 0.7,
    uncertainty: 0.6,
    constraints: ["keep cost low"],
    successCriteria: ["return deterministic summary"]
  };

  const orchestrator = new AdvisorOrchestrator({
    defaultConfig,
    roles,
    strategies,
    candidateModels,
    openclawConfig
  });

  const result = await orchestrator.processTask(task, { strategy: "balanced" });
  process.stdout.write(`${JSON.stringify({
    discoveredOpenClawConfigPath: openclawConfig.sourcePath,
    discoveredOpenClawConfigPaths: openclawConfig.sourcePaths,
    ...result
  }, null, 2)}\n`);
}

main().catch((error) => {
  process.stderr.write(`${error.stack || error.message}\n`);
  process.exitCode = 1;
});