import { afterEach, expect, it } from "vitest";
import { navigate, push, replace, replaceNavigate, usePathname } from "../src/index";

afterEach(() => replaceNavigate("/"));

it("encodes route parameters and merges the query string", () => {
    navigate("/photos/:id?tab=old", { id: "a/b" }, { tab: "new", page: 2, skip: null });
    expect(usePathname()).toBe("/photos/a%2Fb?tab=new&page=2");
    expect(location.pathname + location.search).toBe(usePathname());
});

it("resolves relative routes and replaces the current history entry", () => {
    navigate("/photos");
    push("view/42");
    expect(usePathname()).toBe("/photos/view/42");
    const length = history.length;
    replace("view/43");
    expect(usePathname()).toBe("/photos/view/43");
    replaceNavigate("/gallery");
    expect(usePathname()).toBe("/gallery");
    expect(history.length).toBe(length);
});
