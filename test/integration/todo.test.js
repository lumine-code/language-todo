const { describe, beforeEach, it } = require("node:test");
const assert = require("node:assert/strict");
const inspect = async (editor) => {
  const result = await editor.analyzeSyntax(
    require.resolve("../../spec/helpers/syntax-tree"),
    "inspect",
  );
  await editor.getBuffer().getLanguageMode().refresh?.();
  return result;
};
describe("TODO grammar", () => {
  let grammar = null;

  beforeEach(async () => {
    await lumine.packages.activatePackage("language-todo");

    grammar = lumine.grammars.grammarForScopeName("text.todo");
  });

  it("parses the grammar", () => {
    assert.ok(grammar);
    assert.equal(grammar.scopeName, "text.todo");
  });

  it("recognizes TODO markers only at word boundaries", async () => {
    const editor = await lumine.workspace.open("sample.todo");
    editor.setText("TODO: fix this");
    editor.setGrammar(grammar);

    const languageMode = editor.getBuffer().languageMode;
    await languageMode.ready;
    let root = await inspect(editor);
    assert.equal(root.type, "program");
    assert.deepEqual(
      root.namedChildren.map((node) => node.type),
      ["todo"],
    );
    assert.deepEqual(
      root.namedChildren[0].namedChildren.map((node) => node.type),
      ["todo_token", "todo_body"],
    );
    assert.equal(root.hasError, false);

    editor.setText("xTODO");
    await languageMode.atTransactionEnd();
    root = await inspect(editor);
    assert.equal(root.type, "program");
    assert.deepEqual(root.namedChildren, []);
  });

  it("rejects marker suffixes and updates the capture when a word boundary changes", async () => {
    const editor = await lumine.workspace.open();
    editor.setGrammar(grammar);
    editor.setText(
      "TODO valid\nFoTODO invalid\nTODO1TODO invalid\nTODO_TODO invalid\nFIXME2BUG invalid",
    );
    const languageMode = editor.getBuffer().languageMode;
    await languageMode.ready;
    let root = await inspect(editor);
    assert.equal(root.hasError, false);
    assert.deepEqual(
      root.namedChildren.map((node) => node.text),
      ["TODO valid"],
    );
    assert.ok(
      !editor
        .scopeDescriptorForBufferPosition([1, 2])
        .getScopesArray()
        .includes("storage.type.class.todo"),
    );

    editor.getBuffer().setTextInRange(
      [
        [1, 0],
        [1, 2],
      ],
      "  ",
    );
    await languageMode.atTransactionEnd();
    root = await inspect(editor);
    assert.deepEqual(
      root.namedChildren.map((node) => node.text),
      ["TODO valid", "TODO invalid"],
    );
    assert.ok(
      editor
        .scopeDescriptorForBufferPosition([1, 2])
        .getScopesArray()
        .includes("storage.type.class.todo"),
    );
  });

  it("keeps NUL characters inside a TODO body without parse errors", async () => {
    const editor = await lumine.workspace.open();
    editor.setGrammar(grammar);
    editor.setText("TODO a\0b\r\nFIXME\r\n");
    await editor.getBuffer().languageMode.ready;
    const root = await inspect(editor);
    assert.equal(root.hasError, false);
    assert.deepEqual(
      root.namedChildren.map((node) => node.text),
      ["TODO a\0b", "FIXME"],
    );
  });
});
