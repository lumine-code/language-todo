const { describe, beforeEach, it } = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

// TODO is an injection-only grammar, so it owns no file type. Assigning it
// directly keeps this completeness check independent of any host grammar's
// node types.

describe("TODO sample fixture", () => {
  let editor;

  beforeEach(async () => {
    await lumine.packages.activatePackage("language-todo");
    editor = await lumine.workspace.open(path.join(__dirname, "../../spec/fixtures", "sample.txt"));
    editor.setGrammar(lumine.grammars.grammarForScopeName("text.todo"));
    await editor.getBuffer().getLanguageMode().ready;
    await editor.getBuffer().getLanguageMode().atTransactionEnd();
    await editor.getBuffer().getLanguageMode().refresh?.();
  });

  function scopesAtStartOf(text) {
    const row = editor.getBuffer().getLines().indexOf(text);
    assert.ok(row > -1);
    return editor.scopeDescriptorForBufferPosition([row, 0]).getScopesArray();
  }

  it("parses under the TODO injection grammar", () => {
    assert.equal(editor.getGrammar().scopeName, "text.todo");
  });

  it("scopes every marker it recognizes", () => {
    const markers = [
      "TODO",
      "FIXME",
      "CHANGED",
      "XXX",
      "IDEA",
      "HACK",
      "NOTE",
      "REVIEW",
      "NB",
      "BUG",
      "QUESTION",
      "COMBAK",
      "TEMP",
      "DEBUG",
      "OPTIMIZE",
      "WARNING",
    ];

    for (const marker of markers) {
      assert.ok(scopesAtStartOf(marker).includes("storage.type.class.todo"));
    }
  });

  it("does not match inside a longer word", () => {
    for (const notAMarker of ["xTODO", "TODOs", "NOTEBOOK", "subTODO"]) {
      assert.ok(!scopesAtStartOf(notAMarker).includes("storage.type.class.todo"));
    }
  });
});
