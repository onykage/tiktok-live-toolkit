export function evaluateConditions(conditions, data) {
  if (!conditions || conditions.length === 0) return true;
  return conditions.every((cond) => evaluateOne(cond, data));
}

function evaluateOne(condition, data) {
  const { field, op, value } = condition;
  const actual = getNestedValue(data, field);

  switch (op) {
    case "eq":
      return actual === value;
    case "neq":
      return actual !== value;
    case "gt":
      return Number(actual) > Number(value);
    case "gte":
      return Number(actual) >= Number(value);
    case "lt":
      return Number(actual) < Number(value);
    case "lte":
      return Number(actual) <= Number(value);
    case "contains":
      return String(actual).toLowerCase().includes(String(value).toLowerCase());
    case "not_contains":
      return !String(actual).toLowerCase().includes(String(value).toLowerCase());
    case "starts_with":
      return String(actual).toLowerCase().startsWith(String(value).toLowerCase());
    case "matches": {
      try {
        return new RegExp(value, "i").test(String(actual));
      } catch {
        return false;
      }
    }
    case "in":
      return Array.isArray(value) && value.includes(actual);
    case "nin":
      return Array.isArray(value) && !value.includes(actual);
    case "exists":
      return actual !== undefined && actual !== null;
    case "not_exists":
      return actual === undefined || actual === null;
    default:
      return false;
  }
}

function getNestedValue(obj, path) {
  if (!path) return obj;
  const parts = path.split(".");
  let current = obj;
  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    current = current[part];
  }
  return current;
}
