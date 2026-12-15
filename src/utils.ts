export function normalizePath(path: string): string {
    if (!path) {
        return "";
    }

    let p = path.trim();

    p = p.replace(/\/+/g, "/");

    if (!p.startsWith("/")) {
        p = "/" + p;
    }

    if (p.length > 1 && p.endsWith("/")) {
        p = p.slice(0, -1);
    }

    return p;
}
