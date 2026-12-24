export const getEnv = (key: string, defaultValue?: string): string => {
    const value = process.env[key];

    if (value === undefined || value === null || value === "") {
        if (defaultValue === undefined || defaultValue === null || defaultValue === "") {
            throw new Error(`Environment variable ${key} is missing`);
        }
        return defaultValue;
    }
    return value;
};
