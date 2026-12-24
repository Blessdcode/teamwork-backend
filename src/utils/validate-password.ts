const rules = [
    { pattern: /.{8,}/, message: "at least 8 characters" },
    { pattern: /[A-Z]/, message: "an uppercase letter" },
    { pattern: /[a-z]/, message: "a lowercase letter" },
    { pattern: /[0-9]/, message: "a number" },
    { pattern: /[^A-Za-z0-9\s]/, message: "a special character" },
];

export const getPasswordError = (password: string): string | null => {
    const missing = rules.filter((rule) => !rule.pattern.test(password));

    if (missing.length === 0) return null;
    return `Password must have ${missing.map((rule) => rule.message).join(", ")}`;
};
