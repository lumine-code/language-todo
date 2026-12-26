const { describe, beforeEach, it } = require("node:test");
const assert = require("node:assert/strict");
describe("TODO injection service", () => {
  beforeEach(async () => {
    await lumine.packages.activatePackage("language-todo");
  });

  it("returns one disposable that owns every registered node type", (t) => {
    const registrations = [];
    t.mock.method(lumine.grammars, "addInjectionPoint", () => {
      const registration = { dispose: t.mock.fn() };
      registrations.push(registration);
      return registration;
    });

    const service = lumine.packages
      .getActivePackage("language-todo")
      .mainModule.provideTodoInjection();
    const disposable = service.addInjectionPoint("source.test", {
      types: ["comment", "string"],
    });

    assert.equal(registrations.length, 2);
    disposable.dispose();
    assert.ok(registrations[0].dispose.mock.callCount() > 0);
    assert.ok(registrations[1].dispose.mock.callCount() > 0);
  });

  it("preserves bounded annotation eligibility and declarative overrides", (t) => {
    const points = [];
    t.mock.method(lumine.grammars, "addInjectionPoint", (_scope, point) => {
      points.push(point);
      return { dispose() {} };
    });
    const service = lumine.packages
      .getActivePackage("language-todo")
      .mainModule.provideTodoInjection();
    const ordinary = { text: "an ordinary comment" };
    for (const text of ["TODO: finish", "NOTE: example", "WARNING: check"]) {
      assert.equal(service.testText(text), true);
      assert.equal(service.testText(text), true);
    }
    for (const text of [ordinary.text, "todo: lowercase", "TODOS are prose", "NOTED"])
      assert.equal(service.testText(text), false);

    service.addInjectionPoint("source.test", { types: "comment" });
    service.addInjectionPoint("source.test", { types: "comment", language: "todo" });
    service.addInjectionPoint("source.test", { types: "comment", language: null });
    assert.equal(points[0].language(ordinary), undefined);
    assert.equal(points[1].language(ordinary), "todo");
    assert.equal(points[2].language({ text: "TODO" }), null);
  });
});
