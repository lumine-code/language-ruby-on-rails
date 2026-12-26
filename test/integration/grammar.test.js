const { describe, beforeEach, it } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const fixture = (name) => path.join(__dirname, "../../spec/fixtures", name);
const packagePath = (name) => path.resolve(__dirname, "../../..", name);

describe("Ruby on Rails Tree-sitter wrappers", () => {
  beforeEach(async () => {
    await lumine.packages.activatePackage(packagePath("language-javascript"));
    await lumine.packages.activatePackage(packagePath("language-ruby"));
    await lumine.packages.activatePackage(packagePath("language-sql"));
    await lumine.packages.activatePackage("language-ruby-on-rails");
  });

  it("exposes only root-only JavaScript and SQL ERB grammars", () => {
    const javascript = lumine.grammars.grammarForScopeName("source.js.rails");
    const sql = lumine.grammars.grammarForScopeName("source.sql.ruby");

    assert.equal(javascript.constructor.name, "TreeSitterGrammar");
    assert.equal(sql.constructor.name, "TreeSitterGrammar");
    assert.deepEqual(javascript.fileTypes, ["js.erb"]);
    assert.deepEqual(sql.fileTypes, ["erbsql", "sql.erb"]);
    assert.deepEqual(javascript.injectionNames, []);
    assert.deepEqual(sql.injectionNames, []);
  });

  it("resolves wrapper and delegated file types deterministically", () => {
    assert.equal(
      lumine.grammars.selectGrammar("application.js.erb", "").scopeName,
      "source.js.rails",
    );
    assert.equal(lumine.grammars.selectGrammar("report.sql.erb", "").scopeName, "source.sql.ruby");
    assert.equal(lumine.grammars.selectGrammar("report.erbsql", "").scopeName, "source.sql.ruby");
    assert.equal(lumine.grammars.selectGrammar("model.rjs", "").scopeName, "source.ruby");
    assert.equal(lumine.grammars.selectGrammar("model.rb", "").scopeName, "source.ruby");
  });

  it("injects Ruby directives and JavaScript content", async () => {
    const editor = await lumine.workspace.open(fixture("sample.js.erb"));
    await editor.languageMode.ready;

    const text = editor.getText();
    const scopesAt = (needle, offset = 0) => {
      const index = text.indexOf(needle) + offset;
      const point = editor.getBuffer().positionForCharacterIndex(index);
      return editor.scopeDescriptorForBufferPosition(point).getScopesArray();
    };

    assert.equal(editor.getGrammar().scopeName, "source.js.rails");
    assert.equal(editor.languageMode.tree.rootNode.hasError, false);
    assert.ok(scopesAt("const").includes("source.js"));
    assert.ok(scopesAt("current_user").includes("source.ruby"));
    assert.ok(scopesAt("enabled").includes("source.ruby"));
    assert.ok(scopesAt("<%", 1).includes("punctuation.section.embedded.begin.erb"));
    assert.ok(scopesAt("<%=", 1).includes("punctuation.section.embedded.begin.erb"));
    assert.ok(scopesAt("Generated").includes("comment.block.erb"));
    for (const scopeName of ["source.ruby", "source.js"]) {
      const layers = editor.languageMode
        .getAllInjectionLayers()
        .filter((layer) => layer.grammar.scopeName === scopeName);
      assert.equal(layers.length, 1);
      assert.equal(layers[0].tree.rootNode.hasError, false);
    }
  });

  it("injects Ruby directives and SQL content", async () => {
    const editor = await lumine.workspace.open(fixture("sample.sql.erb"));
    await editor.languageMode.ready;

    const text = editor.getText();
    const scopesAt = (needle) => {
      const index = text.indexOf(needle);
      const point = editor.getBuffer().positionForCharacterIndex(index);
      return editor.scopeDescriptorForBufferPosition(point).getScopesArray();
    };

    assert.equal(editor.getGrammar().scopeName, "source.sql.ruby");
    assert.equal(editor.languageMode.tree.rootNode.hasError, false);
    assert.ok(scopesAt("SELECT").includes("source.sql"));
    assert.ok(scopesAt("active_only").includes("source.ruby"));
    assert.ok(scopesAt("Report").includes("comment.block.erb"));
    for (const scopeName of ["source.ruby", "source.sql"]) {
      const layers = editor.languageMode
        .getAllInjectionLayers()
        .filter((layer) => layer.grammar.scopeName === scopeName);
      assert.equal(layers.length, 1);
      assert.equal(layers[0].tree.rootNode.hasError, false);
    }
  });
});
