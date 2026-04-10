class ProviderClient {
  constructor(registry = {}) {
    this.registry = registry;
  }

  async invoke(roleConfig = {}, payload = {}) {
    const provider = roleConfig.provider || "stub";
    const handler = this.registry[provider];

    if (typeof handler === "function") {
      return handler(roleConfig, payload);
    }

    return ProviderClient.stubResponse(roleConfig, payload);
  }

  static stubResponse(roleConfig = {}, payload = {}) {
    const role = roleConfig.alias || roleConfig.model || "unknown-role";
    const summary = payload.purpose || "no-purpose";

    if (payload.forceFailure) {
      throw new Error(`Stubbed failure for ${role} during ${summary}.`);
    }

    return {
      role,
      provider: roleConfig.provider || "stub",
      purpose: summary,
      content: `Stubbed ${role} response for ${summary}.`,
      usage: {
        inputTokens: 800,
        outputTokens: 220
      },
      metadata: {
        stubbed: true
      }
    };
  }
}

module.exports = {
  ProviderClient
};