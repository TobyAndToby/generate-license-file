import { expect, type Mock } from "bun:test";

/**
 * Sets how a mock responds to particular arguments. Arguments are compared by deep equality, so asymmetric matchers
 * such as `expect.anything()` work. When several rules match a call, the one added last wins. A call that matches no
 * rule goes to whatever implementation the mock had before. Resetting the mock drops its rules.
 */
export const when = <Result>(mock: Mock<(...args: any[]) => Result>) => ({
  calledWith: (...expected: unknown[]) => {
    const addRule = (respond: () => unknown) => {
      const rules = getRules(mock);
      rules.unshift({ expected, respond });
    };

    return {
      thenReturn: (value: Result) => addRule(() => value),
      thenResolve: (value: Awaited<Result>) => addRule(() => Promise.resolve(value)),
      thenReject: (error: unknown) => addRule(() => Promise.reject(error)),
      thenThrow: (error: unknown) =>
        addRule(() => {
          throw error;
        }),
    };
  },
});

type Rule = {
  expected: unknown[];
  respond: () => unknown;
};

// Keyed by the implementation installed on the mock, so that a mock which has been reset starts with no rules
const rulesByImplementation = new WeakMap<(...args: never[]) => unknown, Rule[]>();

const getRules = (mock: Mock<(...args: any[]) => any>) => {
  const previousImplementation = mock.getMockImplementation();
  const existingRules = previousImplementation && rulesByImplementation.get(previousImplementation);
  if (existingRules) {
    return existingRules;
  }

  const rules: Rule[] = [];
  const implementation = (...args: unknown[]) => {
    const rule = rules.find(({ expected }) => isMatch(args, expected));
    if (rule) {
      return rule.respond();
    }
    return previousImplementation?.(...args);
  };

  rulesByImplementation.set(implementation, rules);
  mock.mockImplementation(implementation);
  return rules;
};

const isMatch = (args: unknown[], expected: unknown[]) => {
  if (args.length !== expected.length) {
    return false;
  }

  // Bun only applies asymmetric matchers inside `expect`, and `Bun.deepEquals` ignores them
  try {
    expect(args).toEqual(expected);
    return true;
  } catch {
    return false;
  }
};
