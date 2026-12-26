const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const snippets = require("../../snippets/main.json");

describe("Ruby on Rails snippets", () => {
  it("makes Rails DSL snippets available in canonical Ruby scopes", () => {
    const rubySelectors = Object.keys(snippets).filter(
      (selector) => selector.includes("meta.rails") || selector.includes("source.ruby.rails"),
    );

    assert.ok(rubySelectors.length > 0);
    for (const selector of rubySelectors) assert.ok(selector.includes(".source.ruby"));
  });

  it("targets the surviving ERB roots", () => {
    const selectors = Object.keys(snippets).join(" ");
    assert.ok(selectors.includes(".text.html.erb"));
    assert.ok(selectors.includes(".source.js.rails"));
    assert.ok(selectors.includes(".source.sql.ruby"));
  });

  it("retains representative Rails and ERB snippets", () => {
    const names = Object.values(snippets).flatMap((group) => Object.keys(group));
    assert.ok(names.includes("Rails.logger.debug"));
    assert.ok(names.includes("resources"));
    assert.ok(names.includes("erb_render_block"));
  });
});
